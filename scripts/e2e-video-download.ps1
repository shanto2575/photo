# Phase 5 video upload + direct-download verification (real Cloudinary bytes).
# Replaces the old ZIP checks: downloads are now individual original files only.
# Precondition: scripts/e2e-upload.ps1 passed (logic identical, video + downloads here).
# Needs: $env:TEMP\dog.mp4 (demo video, downloaded by a prior step).
$ErrorActionPreference = "Stop"
$base = "http://localhost:3000"
$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession

$login = Invoke-RestMethod -Uri "$base/api/auth/sign-in/email" -Method Post `
  -WebSession $session -Headers @{ "Content-Type" = "application/json"; Origin = $base } `
  -Body '{"email":"test@mediavault.dev","password":"password123"}'
Write-Output "1. login ok"

# Pre-clean: permanently delete ANY registered media left by earlier failed runs
# (real publicIds under media-vault/...). Seed docs (publicId seed-*) dropped by seed script.
$list = Invoke-RestMethod -Uri "$base/api/media?limit=50" -WebSession $session
foreach ($item in $list.items) {
  if ($item.publicId -like "media-vault/*") {
    Invoke-RestMethod -Uri "$base/api/media/$($item.id)" -Method Delete -WebSession $session | Out-Null
    Invoke-RestMethod -Uri "$base/api/trash/$($item.id)" -Method Delete -WebSession $session | Out-Null
  }
}
Write-Output "2. pre-cleaned $($list.items.Count) listed items"

$tmpVideo = Join-Path $env:TEMP "dog.mp4"
$size = (Get-Item $tmpVideo).Length

$sign = Invoke-RestMethod -Uri "$base/api/media/upload/sign" -Method Post `
  -WebSession $session -Headers @{ "Content-Type" = "application/json" } `
  -Body (@{ originalName = "dog.mp4"; size = $size; count = 1 } | ConvertTo-Json)
$sig = $sign.signature
if ($sig.resource_type -ne "video") { throw "FAIL sign should be video" }
Write-Output "3. video sign ok: resource_type=$($sig.resource_type)"

$uploadUrl = "https://api.cloudinary.com/v1_1/$($sig.cloud_name)/video/upload"
$up = curl.exe -s -X POST $uploadUrl `
  -F "file=@$tmpVideo" `
  -F "cloud_name=$($sig.cloud_name)" `
  -F "api_key=$($sig.api_key)" `
  -F "timestamp=$($sig.timestamp)" `
  -F "signature=$($sig.signature)" `
  -F "folder=$($sig.folder)" `
  -F "public_id=$($sig.public_id)" `
  -F "resource_type=video" `
  -F "type=$($sig.type)" | ConvertFrom-Json
if (-not $up.public_id) { throw "FAIL video upload: $($up | ConvertTo-Json)" }
Write-Output "4. video direct upload ok: bytes=$($up.bytes) duration=$($up.duration)"

$reg = Invoke-RestMethod -Uri "$base/api/media" -Method Post `
  -WebSession $session -Headers @{ "Content-Type" = "application/json" } `
  -Body (@{ publicId = $up.public_id; type = "video"; originalName = "dog.mp4" } | ConvertTo-Json)
$videoId = $reg.media.id
if ($reg.media.duration -le 0) { throw "FAIL duration missing" }
if ($reg.media.originalName -ne "dog.mp4") { throw "FAIL originalName not preserved: $($reg.media.originalName)" }
Write-Output "5. video registered: id=$videoId duration=$($reg.media.duration) size=$($reg.media.size)"

# Video poster thumbnail must render.
$list2 = Invoke-RestMethod -Uri "$base/api/media?limit=10" -WebSession $session
$video = $list2.items | Where-Object { $_.id -eq $videoId }
if (-not $video) { throw "FAIL video not listed" }
$poster = curl.exe -s -o NUL -w "%{http_code}" $video.thumbnailUrl
if ($poster -ne "200") { throw "FAIL video poster HTTP $poster" }
Write-Output "6. video poster renders 200"

# Original signed video URL renders (HEAD-ish check).
$vidUrl = curl.exe -s -o NUL -w "%{http_code}" $video.url
if ($vidUrl -ne "200") { throw "FAIL video URL HTTP $vidUrl" }
Write-Output "7. video original renders 200"

# Upload 2 REAL tiny images for the multi-download test (seeds are DB-only, no Cloudinary bytes).
$tinyB64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
$tinyPath = Join-Path $env:TEMP "mv-e2e-tiny.png"
[IO.File]::WriteAllBytes($tinyPath, [Convert]::FromBase64String($tinyB64))
$tinySize = (Get-Item $tinyPath).Length
$ids = @($videoId)
foreach ($name in @("mv-e2e-a.png", "mv-e2e-b.png")) {
  $isign = Invoke-RestMethod -Uri "$base/api/media/upload/sign" -Method Post `
    -WebSession $session -Headers @{ "Content-Type" = "application/json" } `
    -Body (@{ originalName = $name; size = $tinySize; count = 3 } | ConvertTo-Json)
  $is = $isign.signature
  $iup = curl.exe -s -X POST "https://api.cloudinary.com/v1_1/$($is.cloud_name)/image/upload" `
    -F "file=@$tinyPath" `
    -F "cloud_name=$($is.cloud_name)" `
    -F "api_key=$($is.api_key)" `
    -F "timestamp=$($is.timestamp)" `
    -F "signature=$($is.signature)" `
    -F "folder=$($is.folder)" `
    -F "public_id=$($is.public_id)" `
    -F "resource_type=image" `
    -F "type=$($is.type)" | ConvertFrom-Json
  if (-not $iup.public_id) { throw "FAIL tiny upload: $($iup | ConvertTo-Json)" }
  $ireg = Invoke-RestMethod -Uri "$base/api/media" -Method Post `
    -WebSession $session -Headers @{ "Content-Type" = "application/json" } `
    -Body (@{ publicId = $iup.public_id; type = "image"; originalName = $name } | ConvertTo-Json)
  $ids += $ireg.media.id
}
Write-Output "8. registered 2 real tiny images (ids: $($ids -join ', '))"

# Direct downloads: every media item downloads individually through the server
# (never a ZIP) with its original name in Content-Disposition and exact bytes.
function Assert-DirectDownload([string]$id, [string]$expectedName, [long]$expectedSize) {
  $dl = Invoke-WebRequest -Uri "$base/api/media/$id/download" `
    -WebSession $session -UseBasicParsing -TimeoutSec 180
  if ($dl.StatusCode -ne 200) { throw "FAIL download HTTP $($dl.StatusCode)" }
  if ($dl.Headers["Content-Disposition"] -notmatch [regex]::Escape($expectedName)) {
    throw "FAIL filename missing: $expectedName ($($dl.Headers['Content-Disposition']))"
  }
  if ($dl.Headers["Content-Type"] -eq "application/zip") { throw "FAIL zip content-type" }
  if ($dl.Content.Length -ne $expectedSize) {
    throw "FAIL size mismatch: got $($dl.Content.Length), expected $expectedSize ($expectedName)"
  }
  Write-Output "   ok: $expectedName -> $($dl.Content.Length) bytes, attachment"
}

Write-Output "9. single downloads (each original, byte-for-byte):"
Assert-DirectDownload $videoId "dog.mp4" $size
Assert-DirectDownload $ids[1] "mv-e2e-a.png" $tinySize
Assert-DirectDownload $ids[2] "mv-e2e-b.png" $tinySize

# Multi-select download = the same single-file endpoint, one call per item
# (the UI runs this queue sequentially; no ZIP server-side).
Write-Output "10. multi-select downloads (sequential, per-file):"
foreach ($id in $ids) {
  $info = $list2.items | Where-Object { $_.id -eq $id }
  Assert-DirectDownload $id $info.originalName $info.size
}

# Album download: same per-file endpoint for the album's items (Phase 9).
$album = Invoke-RestMethod -Uri "$base/api/albums" -Method Post `
  -WebSession $session -Headers @{ "Content-Type" = "application/json" } `
  -Body (@{ name = "e2e-album"; description = "e2e test" } | ConvertTo-Json)
$albumId = $album.album.id
foreach ($id in $ids) {
  Invoke-RestMethod -Uri "$base/api/albums/$albumId/media" -Method Post `
    -WebSession $session -Headers @{ "Content-Type" = "application/json" } `
    -Body (@{ mediaIds = @($id) } | ConvertTo-Json) | Out-Null
}
Write-Output "11. album downloads (direct, per-item):"
foreach ($id in $ids) {
  $info = $list2.items | Where-Object { $_.id -eq $id }
  Assert-DirectDownload $id $info.originalName $info.size
}

# Cleanup: delete album + permanent-delete all created media (asset destroyed).
Invoke-RestMethod -Uri "$base/api/albums/$albumId" -Method Delete -WebSession $session | Out-Null
foreach ($id in $ids) {
  Invoke-RestMethod -Uri "$base/api/media/$id" -Method Delete -WebSession $session | Out-Null
  Invoke-RestMethod -Uri "$base/api/trash/$id" -Method Delete -WebSession $session | Out-Null
}
npx.cmd tsx --tsconfig scripts/tsconfig.json scripts/clean-seed.ts | Out-Null
Remove-Item $tmpVideo, $tinyPath -ErrorAction SilentlyContinue
Write-Output "12. cleanup done"
Write-Output "E2E VIDEO+DOWNLOAD: ALL PASS"