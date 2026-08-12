$ErrorActionPreference = "Stop"
$base = "http://localhost:3000"
$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
Invoke-RestMethod -Uri "$base/api/auth/sign-in/email" -Method Post `
  -WebSession $session -Headers @{ "Content-Type" = "application/json"; Origin = $base } `
  -Body '{"email":"test@mediavault.dev","password":"password123"}' | Out-Null

function Get-Json([string]$path) {
  return (Invoke-WebRequest -Uri "$base$path" -WebSession $session -UseBasicParsing).Content
}

$all = (Get-Json "/api/media?sort=size-asc") | ConvertFrom-Json
$target = $all.items | Where-Object { $_.originalName -eq "receipt_scan.webp" } | Select-Object -First 1
if (-not $target) {
  $smallest = $all.items | Select-Object -First 1
  $target = $smallest
  Write-Output "receipt already deleted; using $($smallest.originalName)"
}
$before = (Get-Json "/api/media") | ConvertFrom-Json
$me0 = (Get-Json "/api/auth/me") | ConvertFrom-Json
$usedBefore = $me0.user.storageUsed

$del = Invoke-RestMethod -Uri "$base/api/media/$($target.id)" -Method Delete -WebSession $session
if (-not $del.deleted) { throw "delete failed" }

$after = (Get-Json "/api/media") | ConvertFrom-Json
if ($after.total -ne ($before.total - 1)) { throw "FAIL total $($after.total) vs $($before.total)" }
Write-Output "ok: item gone from gallery"

$expected = $usedBefore - $target.size

$me = (Get-Json "/api/auth/me") | ConvertFrom-Json
if ($me.user.storageUsed -ne $expected) { throw "FAIL storageUsed $($me.user.storageUsed) != $expected" }
Write-Output "ok: storageUsed decremented ($($me.user.storageUsed))"

$p2 = (Invoke-WebRequest -Uri "$base/photos" -WebSession $session -UseBasicParsing).Content
if ($p2 -notmatch "MediaViewer" -and $p2 -notmatch "dialog") { throw "viewer not in page" }
Write-Output "ok: photos page includes viewer"

# Leave the seed intact: restore the deleted item (idempotent smoke runs).
$restored = Invoke-RestMethod -Uri "$base/api/trash/$($target.id)/restore" -Method Post -WebSession $session
if (-not $restored.restored) { throw "restore failed" }
Write-Output "ok: item restored to gallery"

Write-Output "PHASE 7 API TESTS PASSED"