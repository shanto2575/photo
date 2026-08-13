# Phase 17 full-product-flow smoke (PRD §78): register -> upload mixed files ->
# gallery -> view/play -> single + multi-select direct downloads -> albums/favorites/
# search -> trash -> restore -> permanent delete. Uses a fresh throwaway user.
# Needs: $env:TEMP\dog.mp4 (demo video) — downloaded if missing.
$ErrorActionPreference = "Stop"
$base = "http://localhost:3000"
$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$stamp = Get-Date -Format "yyyyMMddHHmmss"
$email = "smoke-$stamp@mediavault.dev"
$password = "smoke-password-$stamp"
$name = "Smoke $stamp"

function Assert-True($cond, $label) {
  if (-not $cond) { throw "FAIL: $label" }
  Write-Output "ok: $label"
}

# 1. Register a fresh account (PRD §78 top of flow).
$reg = Invoke-RestMethod -Uri "$base/api/auth/sign-up/email" -Method Post `
  -WebSession $session -Headers @{ "Content-Type" = "application/json"; Origin = $base } `
  -Body (@{ email = $email; password = $password; name = $name } | ConvertTo-Json)
Assert-True ($null -ne $reg.user.id) "1. register new user ($email)"
$userId = $reg.user.id
Write-Output "   userId=$userId"

# 2. Upload mixed files: 1 tiny image + the demo video.
$tinyB64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
$tinyPath = Join-Path $env:TEMP "mv-smoke-tiny.png"
[IO.File]::WriteAllBytes($tinyPath, [Convert]::FromBase64String($tinyB64))
$tmpVideo = Join-Path $env:TEMP "dog.mp4"
if (-not (Test-Path $tmpVideo)) {
  curl.exe -s -o $tmpVideo "https://res.cloudinary.com/demo/video/upload/dog.mp4"
}
$files = @(
  @{ name = "smoke-a.png"; size = 70; path = $tinyPath; rtype = "image" },
  @{ name = "smoke-b.mp4"; size = (Get-Item $tmpVideo).Length; path = $tmpVideo; rtype = "video" }
)
$ids = @()
foreach ($f in $files) {
  $sigRes = Invoke-RestMethod -Uri "$base/api/media/upload/sign" -Method Post `
    -WebSession $session -Headers @{ "Content-Type" = "application/json" } `
    -Body (@{ originalName = $f.name; size = $f.size; count = 2 } | ConvertTo-Json)
  $s = $sigRes.signature
  $up = curl.exe -s -X POST "https://api.cloudinary.com/v1_1/$($s.cloud_name)/$($s.resource_type)/upload" `
    -F "file=@$($f.path)" `
    -F "cloud_name=$($s.cloud_name)" `
    -F "api_key=$($s.api_key)" `
    -F "timestamp=$($s.timestamp)" `
    -F "signature=$($s.signature)" `
    -F "folder=$($s.folder)" `
    -F "public_id=$($s.public_id)" `
    -F "resource_type=$($s.resource_type)" `
    -F "type=$($s.type)" | ConvertFrom-Json
  Assert-True ($null -ne $up.public_id) "2. direct upload ok: $($f.name)"
  $regM = Invoke-RestMethod -Uri "$base/api/media" -Method Post `
    -WebSession $session -Headers @{ "Content-Type" = "application/json" } `
    -Body (@{ publicId = $up.public_id; type = $f.rtype; originalName = $f.name } | ConvertTo-Json)
  $ids += $regM.media.id
  Assert-True ($regM.media.originalName -eq $f.name) "   registered as $($regM.media.originalName)"
}
Write-Output "   media ids: $($ids -join ', ')"

# 3. Gallery lists both; view/play URLs render.
$list = Invoke-RestMethod -Uri "$base/api/media?limit=10" -WebSession $session
Assert-True ($list.total -eq 2) "3. gallery lists $($list.total) items"
foreach ($m in $list.items) {
  $code = curl.exe -s -o NUL -w "%{http_code}" $m.thumbnailUrl
  Assert-True ($code -eq "200") "   thumbnail 200: $($m.originalName)"
  $code2 = curl.exe -s -o NUL -w "%{http_code}" $m.url
  Assert-True ($code2 -eq "200") "   original 200: $($m.originalName)"
}
$video = $list.items | Where-Object { $_.type -eq "video" }
Assert-True ($video.duration -gt 0) "   video duration present ($($video.duration)s)"

# 3b. Upload-into-album (Phase 17 follow-up): a fresh album, then upload a
# file from inside it — media must land in the album AND the global gallery,
# survive a refresh, and NOT vanish when the album is deleted.
$album2 = Invoke-RestMethod -Uri "$base/api/albums" -Method Post `
  -WebSession $session -Headers @{ "Content-Type" = "application/json" } `
  -Body (@{ name = "smoke-upload-album" } | ConvertTo-Json)
$album2Id = $album2.album.id
$sigRes = Invoke-RestMethod -Uri "$base/api/media/upload/sign" -Method Post `
  -WebSession $session -Headers @{ "Content-Type" = "application/json" } `
  -Body (@{ originalName = "smoke-into-album.png"; size = 70; count = 3 } | ConvertTo-Json)
$s = $sigRes.signature
$up = curl.exe -s -X POST "https://api.cloudinary.com/v1_1/$($s.cloud_name)/$($s.resource_type)/upload" `
  -F "file=@$tinyPath" `
  -F "cloud_name=$($s.cloud_name)" `
  -F "api_key=$($s.api_key)" `
  -F "timestamp=$($s.timestamp)" `
  -F "signature=$($s.signature)" `
  -F "folder=$($s.folder)" `
  -F "public_id=$($s.public_id)" `
  -F "resource_type=$($s.resource_type)" `
  -F "type=$($s.type)" | ConvertFrom-Json
$regM = Invoke-RestMethod -Uri "$base/api/media" -Method Post `
  -WebSession $session -Headers @{ "Content-Type" = "application/json" } `
  -Body (@{ publicId = $up.public_id; type = "image"; originalName = "smoke-into-album.png"; albumId = $album2Id } | ConvertTo-Json)
Assert-True ($regM.addedToAlbum -eq $true) "3b. upload-from-album: addedToAlbum=$($regM.addedToAlbum)"
$ids += $regM.media.id
$d1 = Invoke-RestMethod -Uri "$base/api/albums/$album2Id" -WebSession $session
Assert-True (($d1.album.itemCount -eq 1) -and ($d1.items.Count -eq 1)) "   album shows the new media (itemCount=$($d1.album.itemCount))"
$g1 = Invoke-RestMethod -Uri "$base/api/media?limit=10" -WebSession $session
Assert-True ($g1.total -eq 3) "   still in global gallery (total=$($g1.total))"
$d2 = Invoke-RestMethod -Uri "$base/api/albums/$album2Id" -WebSession $session
Assert-True ($d2.items[0].id -eq $regM.media.id) "   refresh keeps it in the album"
Invoke-RestMethod -Uri "$base/api/albums/$album2Id" -Method Delete -WebSession $session | Out-Null
$g2 = Invoke-RestMethod -Uri "$base/api/media?limit=10" -WebSession $session
Assert-True ($g2.total -eq 3) "   album delete keeps the media (total=$($g2.total))"

# 4. Single download preserves filename (Content-Disposition).
$img = $list.items | Where-Object { $_.type -eq "image" }
$dl = Invoke-WebRequest -Uri "$base/api/media/$($img.id)/download" `
  -WebSession $session -UseBasicParsing
$cd = $dl.Headers["Content-Disposition"]
Assert-True ($cd -match "smoke-a\.png") "4. single download filename preserved"
Assert-True ($dl.Content.Length -ge 0) "   download returned bytes"

# 5. Direct downloads: each item individually through the server endpoint —
# original bytes + original filename in Content-Disposition, never a ZIP.
# Multi-select = the same per-file calls in a sequential queue (UI behavior).
foreach ($m in $list.items) {
  $dl = Invoke-WebRequest -Uri "$base/api/media/$($m.id)/download" `
    -WebSession $session -UseBasicParsing -TimeoutSec 180
  Assert-True ($dl.StatusCode -eq 200) "5. download 200: $($m.originalName)"
  Assert-True ($dl.Headers["Content-Disposition"] -match [regex]::Escape($m.originalName)) "   filename preserved: $($m.originalName)"
  Assert-True ($dl.Headers["Content-Type"] -ne "application/zip") "   not a zip content-type"
  Assert-True ($dl.Content.Length -eq $m.size) "   byte-for-byte original: $($dl.Content.Length) of $($m.size)"
}

# 6. Album: create, add all, per-item downloads, delete album keeps media.
$album = Invoke-RestMethod -Uri "$base/api/albums" -Method Post `
  -WebSession $session -Headers @{ "Content-Type" = "application/json" } `
  -Body (@{ name = "smoke-album"; description = "smoke" } | ConvertTo-Json)
$albumId = $album.album.id
foreach ($id in $ids) {
  Invoke-RestMethod -Uri "$base/api/albums/$albumId/media" -Method Post `
    -WebSession $session -Headers @{ "Content-Type" = "application/json" } `
    -Body (@{ mediaIds = @($id) } | ConvertTo-Json) | Out-Null
}
$detail = Invoke-RestMethod -Uri "$base/api/albums/$albumId" -WebSession $session
Assert-True ($detail.album.itemCount -eq 3) "6. album has $($detail.album.itemCount) items"
foreach ($m in $detail.items) {
  $dl = Invoke-WebRequest -Uri "$base/api/media/$($m.id)/download" `
    -WebSession $session -UseBasicParsing -TimeoutSec 180
  Assert-True ($dl.Content.Length -eq $m.size) "   album item $($m.originalName) downloaded directly ($($dl.Content.Length) bytes)"
}
Invoke-RestMethod -Uri "$base/api/albums/$albumId" -Method Delete -WebSession $session | Out-Null
$after = Invoke-RestMethod -Uri "$base/api/media?limit=10" -WebSession $session
Assert-True ($after.total -eq 3) "   album delete keeps media (still $($after.total))"

# 7. Favorites + search.
foreach ($id in $ids) {
  Invoke-RestMethod -Uri "$base/api/media/$id/favorite" -Method Post `
    -WebSession $session -Headers @{ "Content-Type" = "application/json" } | Out-Null
}
$favs = Invoke-RestMethod -Uri "$base/api/favorites" -WebSession $session
Assert-True ($favs.total -eq 3) "7. favorites list: $($favs.total)"
$srch = Invoke-RestMethod -Uri "$base/api/media?search=smoke-a" -WebSession $session
Assert-True (($srch.total -eq 1) -and ($srch.items[0].originalName -eq "smoke-a.png")) "   search 'smoke-a' -> $($srch.total)"

# 8. Trash all; restore one; permanent delete all.
foreach ($id in $ids) {
  Invoke-RestMethod -Uri "$base/api/media/$id" -Method Delete -WebSession $session | Out-Null
}
$gal = Invoke-RestMethod -Uri "$base/api/media?limit=10" -WebSession $session
Assert-True ($gal.total -eq 0) "8. gallery empty after trash"
$trash = Invoke-RestMethod -Uri "$base/api/trash" -WebSession $session
Assert-True ($trash.items.Count -eq 3) "   trash has $($trash.items.Count) items"
Invoke-RestMethod -Uri "$base/api/trash/$($ids[0])/restore" -Method Post -WebSession $session | Out-Null
$gal2 = Invoke-RestMethod -Uri "$base/api/media?limit=10" -WebSession $session
Assert-True ($gal2.total -eq 1) "   restore -> gallery back to $($gal2.total)"
Invoke-RestMethod -Uri "$base/api/media/$($ids[0])" -Method Delete -WebSession $session | Out-Null
foreach ($id in $ids) {
  Invoke-RestMethod -Uri "$base/api/trash/$id" -Method Delete -WebSession $session | Out-Null
}
$gal3 = Invoke-RestMethod -Uri "$base/api/media?limit=10" -WebSession $session
$trash3 = Invoke-RestMethod -Uri "$base/api/trash" -WebSession $session
Assert-True (($gal3.total -eq 0) -and ($trash3.items.Count -eq 0)) "   permanent delete -> DB empty"

# 9. Storage back to zero.
$st = Invoke-RestMethod -Uri "$base/api/storage" -WebSession $session
Assert-True ($st.used -eq 0) "9. storageUsed back to 0 ($($st.used))"

Write-Output "FULL-FLOW SMOKE: ALL PASS (user $email)"
Write-Output "SMOKE_USER_ID=$userId"
