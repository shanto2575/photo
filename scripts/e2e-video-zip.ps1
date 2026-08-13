# Phase 5 video upload + ZIP verification (real Cloudinary bytes).
# Precondition: scripts/e2e-upload.ps1 passed (logic identical, video + zip here).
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

# Upload 2 REAL tiny images for the ZIP test (seeds are DB-only, no Cloudinary bytes).
$tinyB64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
$tinyPath = Join-Path $env:TEMP "mv-e2e-tiny.png"
[IO.File]::WriteAllBytes($tinyPath, [Convert]::FromBase64String($tinyB64))
$ids = @($videoId)
foreach ($name in @("mv-e2e-a.png", "mv-e2e-b.png")) {
  $isign = Invoke-RestMethod -Uri "$base/api/media/upload/sign" -Method Post `
    -WebSession $session -Headers @{ "Content-Type" = "application/json" } `
    -Body (@{ originalName = $name; size = 70; count = 3 } | ConvertTo-Json)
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

# Bulk ZIP: video + 2 real images -> real ZIP bytes with original filenames.
$body = @{ ids = $ids } | ConvertTo-Json
$zipPath = Join-Path $env:TEMP "mv-e2e.zip"
$zipResp = Invoke-WebRequest -Uri "$base/api/media/bulk-download" -Method Post `
  -WebSession $session -Headers @{ "Content-Type" = "application/json" } `
  -Body $body -UseBasicParsing -TimeoutSec 180
if ($zipResp.StatusCode -ne 200) { throw "FAIL zip HTTP $($zipResp.StatusCode)" }
[IO.File]::WriteAllBytes($zipPath, $zipResp.Content)
$zipSize = (Get-Item $zipPath).Length
$zipMagic = [BitConverter]::ToString(([IO.File]::ReadAllBytes($zipPath))[0..3])
if ($zipMagic -notmatch "50-4B") { throw "FAIL not a zip: magic $zipMagic" }
Write-Output "9. ZIP downloaded: $zipSize bytes (magic $zipMagic)"

Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [IO.Compression.ZipFile]::OpenRead($zipPath)
$names = @($zip.Entries | ForEach-Object { $_.Name })
Write-Output "10. ZIP entries: $($names -join ', ')"
if (($zip.Entries | Where-Object { $_.Length -eq $size }).Count -lt 1) { throw "FAIL video not in zip at original size" }
if (($names | Where-Object { $_ -eq "dog.mp4" }).Count -lt 1) { throw "FAIL dog.mp4 missing from zip" }
if (($names | Where-Object { $_ -eq "mv-e2e-a.png" }).Count -lt 1) { throw "FAIL mv-e2e-a.png missing" }
if (($names | Where-Object { $_ -eq "mv-e2e-b.png" }).Count -lt 1) { throw "FAIL mv-e2e-b.png missing" }
$zip.Dispose()

# Album ZIP reuses the same path (Phase 9) — create album, add media, download.
$album = Invoke-RestMethod -Uri "$base/api/albums" -Method Post `
  -WebSession $session -Headers @{ "Content-Type" = "application/json" } `
  -Body (@{ name = "e2e-album"; description = "e2e test" } | ConvertTo-Json)
$albumId = $album.album.id
foreach ($id in $ids) {
  Invoke-RestMethod -Uri "$base/api/albums/$albumId/media" -Method Post `
    -WebSession $session -Headers @{ "Content-Type" = "application/json" } `
    -Body (@{ mediaIds = @($id) } | ConvertTo-Json) | Out-Null
}
$albumZip = Join-Path $env:TEMP "mv-e2e-album.zip"
$albumResp = Invoke-WebRequest -Uri "$base/api/albums/$albumId/download" `
  -WebSession $session -UseBasicParsing -TimeoutSec 180
if ($albumResp.StatusCode -ne 200) { throw "FAIL album zip HTTP $($albumResp.StatusCode)" }
[IO.File]::WriteAllBytes($albumZip, $albumResp.Content)
$albumMagic = [BitConverter]::ToString(([IO.File]::ReadAllBytes($albumZip))[0..3])
if ($albumMagic -notmatch "50-4B") { throw "FAIL album zip magic $albumMagic" }
Write-Output "11. album ZIP ok ($(Get-Item $albumZip).Length bytes)"

# Cleanup: delete album + permanent-delete all created media (asset destroyed).
Invoke-RestMethod -Uri "$base/api/albums/$albumId" -Method Delete -WebSession $session | Out-Null
foreach ($id in $ids) {
  Invoke-RestMethod -Uri "$base/api/media/$id" -Method Delete -WebSession $session | Out-Null
  Invoke-RestMethod -Uri "$base/api/trash/$id" -Method Delete -WebSession $session | Out-Null
}
npx.cmd tsx --tsconfig scripts/tsconfig.json scripts/clean-seed.ts | Out-Null
Remove-Item $zipPath, $albumZip, $tmpVideo, $tinyPath -ErrorAction SilentlyContinue
Write-Output "12. cleanup done"
Write-Output "E2E VIDEO+ZIP: ALL PASS"