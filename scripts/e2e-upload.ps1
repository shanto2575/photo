# Phase 4/5 end-to-end verification against REAL Cloudinary + dev server.
# Flow: login -> sign -> direct upload (browser-style multipart) -> register
# record -> signed URL renders -> thumbnail renders -> storageUsed increments
# -> soft delete -> restore -> permanent delete (Cloudinary destroy) -> cleanup.
# Usage:  npx tsx --tsconfig scripts/tsconfig.json scripts/seed-media.ts (optional seed)
#         powershell -File scripts/e2e-upload.ps1
$ErrorActionPreference = "Stop"
$base = "http://localhost:3000"
$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession

$login = Invoke-RestMethod -Uri "$base/api/auth/sign-in/email" -Method Post `
  -WebSession $session -Headers @{ "Content-Type" = "application/json"; Origin = $base } `
  -Body '{"email":"test@mediavault.dev","password":"password123"}'
Write-Output "1. login ok: $($login.user.email)"

$storageBefore = (Invoke-RestMethod -Uri "$base/api/storage" -WebSession $session).used

# 1x1 transparent PNG (base64) -> write to temp file, upload as multipart.
$tmp = Join-Path $env:TEMP "mv-e2e-tiny.png"
$bytes = [Convert]::FromBase64String("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==")
[IO.File]::WriteAllBytes($tmp, $bytes)

$sign = Invoke-RestMethod -Uri "$base/api/media/upload/sign" -Method Post `
  -WebSession $session -Headers @{ "Content-Type" = "application/json" } `
  -Body '{"originalName":"e2e-tiny.png","size":70,"count":1}'
$sig = $sign.signature
Write-Output "2. sign ok: resource_type=$($sig.resource_type) folder=$($sig.folder) public_id=$($sig.public_id)"

# Browser-style direct upload to Cloudinary: multipart form with the signed params.
$uploadUrl = "https://api.cloudinary.com/v1_1/$($sig.cloud_name)/$($sig.resource_type)/upload"
$curlArgs = @(
  "-s", "-X", "POST", $uploadUrl,
  "-F", "file=@$tmp",
  "-F", "cloud_name=$($sig.cloud_name)",
  "-F", "api_key=$($sig.api_key)",
  "-F", "timestamp=$($sig.timestamp)",
  "-F", "signature=$($sig.signature)",
  "-F", "folder=$($sig.folder)",
  "-F", "public_id=$($sig.public_id)",
  "-F", "resource_type=$($sig.resource_type)",
  "-F", "type=$($sig.type)"
)
$up = curl.exe $curlArgs | ConvertFrom-Json
if (-not $up.public_id) { throw "FAIL direct upload: $($up | ConvertTo-Json)" }
Write-Output "3. direct upload ok: public_id=$($up.public_id) bytes=$($up.bytes) type=$($up.type)"

# Register the media record (server re-fetches authoritative metadata).
$reg = Invoke-RestMethod -Uri "$base/api/media" -Method Post `
  -WebSession $session -Headers @{ "Content-Type" = "application/json" } `
  -Body (@{ publicId = $up.public_id; type = $up.resource_type } | ConvertTo-Json)
Write-Output "4. register ok: id=$($reg.media.id) size=$($reg.media.size)"

# storageUsed must have incremented by exactly the asset size.
$storageAfter = (Invoke-RestMethod -Uri "$base/api/storage" -WebSession $session).used
$delta = $storageAfter - $storageBefore
if ($delta -ne $up.bytes) { throw "FAIL storage delta=$delta expected=$($up.bytes)" }
Write-Output "5. storageUsed increment ok: +$delta bytes"

# Signed URLs render (authenticated delivery).
$list = Invoke-RestMethod -Uri "$base/api/media?limit=5" -WebSession $session
$media = $list.items | Where-Object { $_.id -eq $reg.media.id }
if (-not $media) { throw "FAIL registered media missing from list" }
$thumb = Invoke-WebRequest -Uri $media.thumbnailUrl -UseBasicParsing -TimeoutSec 60
if ($thumb.StatusCode -ne 200) { throw "FAIL thumbnail HTTP $($thumb.StatusCode)" }
Write-Output "6. thumbnail (signed, w_400) renders 200"

$orig = Invoke-WebRequest -Uri $media.url -UseBasicParsing -TimeoutSec 60
if ($orig.StatusCode -ne 200) { throw "FAIL original HTTP $($orig.StatusCode)" }
Write-Output "7. original (signed) renders 200"

# Single download endpoint: proxies the authenticated original with
# Content-Disposition preserving the original filename (Phase 8 decision).
$dl = Invoke-WebRequest -Uri "$base/api/media/$($media.id)/download" -WebSession $session -UseBasicParsing -TimeoutSec 60
if ($dl.StatusCode -ne 200) { throw "FAIL download HTTP $($dl.StatusCode)" }
$cd = $dl.Headers["Content-Disposition"]
if (-not $cd -or $cd -notmatch "attachment") { throw "FAIL Content-Disposition missing: $cd" }
Write-Output "8. download ok: Content-Disposition present"

# Soft delete -> trash -> restore (check by id; name is the publicId suffix).
Invoke-RestMethod -Uri "$base/api/media/$($media.id)" -Method Delete -WebSession $session | Out-Null
$trashList = Invoke-RestMethod -Uri "$base/api/trash?limit=20" -WebSession $session
if (-not ($trashList.items | Where-Object { $_.id -eq $media.id })) { throw "FAIL item missing from trash" }
Write-Output "9. soft delete -> trash ok"

Invoke-RestMethod -Uri "$base/api/trash/$($media.id)/restore" -Method Post -WebSession $session | Out-Null
$restoredList = Invoke-RestMethod -Uri "$base/api/media?limit=20" -WebSession $session
if (-not ($restoredList.items | Where-Object { $_.id -eq $media.id })) { throw "FAIL restore failed" }
Write-Output "10. restore ok"

# Permanent delete: DB record gone + Cloudinary asset destroyed.
Invoke-RestMethod -Uri "$base/api/media/$($media.id)" -Method Delete -WebSession $session | Out-Null
Invoke-RestMethod -Uri "$base/api/trash/$($media.id)" -Method Delete -WebSession $session | Out-Null
$goneList = Invoke-RestMethod -Uri "$base/api/trash?limit=20" -WebSession $session
if ($goneList.items | Where-Object { $_.id -eq $media.id }) { throw "FAIL permanent delete" }
Write-Output "11. permanent delete ok (DB record removed)"

# Verify Cloudinary destroy actually removed the asset. All app assets are
# type=authenticated — check THAT type (checking /upload silently passes: the
# authenticated asset never appears there, learned the hard way in Phase 17).
$envFile = Join-Path (Get-Location) ".env.local"
$env = @{}
foreach ($line in Get-Content $envFile) {
  $m = [regex]::Match($line, "^([A-Z_]+)=(.+)$")
  if ($m.Success) { $env[$m.Groups[1].Value] = $m.Groups[2].Value }
}
$res = Invoke-RestMethod -Uri "https://api.cloudinary.com/v1_1/$($env.CLOUDINARY_CLOUD_NAME)/resources/image/authenticated?prefix=$($sig.folder)&max_results=500" -Headers @{ "Authorization" = "Basic $([Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes("$($env.CLOUDINARY_API_KEY):$($env.CLOUDINARY_API_SECRET)")))" }
$found = $res.resources | Where-Object { $_.public_id -eq $sig.public_id }
if ($found) { throw "FAIL asset still exists on Cloudinary after destroy" }
Write-Output "12. Cloudinary destroy verified (asset absent from authenticated)"

Remove-Item $tmp -ErrorAction SilentlyContinue
Write-Output "E2E UPLOAD: ALL PASS"
