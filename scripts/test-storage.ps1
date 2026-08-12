$ErrorActionPreference = "Stop"
$base = "http://localhost:3000"

$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
Invoke-RestMethod -Uri "$base/api/auth/sign-in/email" -Method Post `
  -WebSession $session -Headers @{ "Content-Type" = "application/json"; Origin = $base } `
  -Body '{"email":"test@mediavault.dev","password":"password123"}' | Out-Null

function Assert-True($cond, $label) {
  if (-not $cond) { throw "FAIL: $label" }
  Write-Output "ok: $label"
}

# Active seed sizes: images 81920+122880+92160+40960+204800 = 542720; video 15728640.
$expectedImages = 542720
$expectedVideos = 15728640
$expectedUsed = $expectedImages + $expectedVideos

$st = Invoke-RestMethod -Uri "$base/api/storage" -WebSession $session
Assert-True ($st.used -eq $expectedUsed) "used sums live Media sizes ($($st.used) = $expectedUsed)"
Assert-True ($st.images -eq $expectedImages) "images = $($st.images)"
Assert-True ($st.videos -eq $expectedVideos) "videos = $($st.videos)"
Assert-True ($st.limit -eq 10737418240) "limit from user record (10 GB)"
Assert-True ($st.percent -eq [Math]::Floor(($expectedUsed / $st.limit) * 100)) "percent computed"

# Trash the 15 MB video -> used drops; restore -> back.
$media = Invoke-RestMethod -Uri "$base/api/media?type=video" -WebSession $session
$vidId = $media.items[0].id
Invoke-RestMethod -Uri "$base/api/media/$vidId" -Method Delete -WebSession $session | Out-Null
$st2 = Invoke-RestMethod -Uri "$base/api/storage" -WebSession $session
Assert-True ($st2.used -eq ($expectedUsed - $expectedVideos)) "trash frees bytes ($($st2.used))"
Assert-True ($st2.videos -eq 0) "videos sum drops to 0"
Invoke-RestMethod -Uri "$base/api/trash/$vidId/restore" -Method Post -WebSession $session | Out-Null
$st3 = Invoke-RestMethod -Uri "$base/api/storage" -WebSession $session
Assert-True ($st3.used -eq $expectedUsed) "restore re-adds bytes ($($st3.used))"

# Pages render.
foreach ($page in @("/settings", "/dashboard", "/profile")) {
  $r = Invoke-WebRequest -Uri "$base$page" -WebSession $session -UseBasicParsing
  if ($r.StatusCode -ne 200) { throw "FAIL page $page -> $($r.StatusCode)" }
  Write-Output "ok: $page renders 200"
}

Write-Output "ALL STORAGE TESTS PASSED"