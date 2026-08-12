$ErrorActionPreference = "Stop"
$base = "http://localhost:3000"

$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$body = '{"email":"test@mediavault.dev","password":"password123"}'

$login = Invoke-RestMethod -Uri "$base/api/auth/sign-in/email" -Method Post `
  -WebSession $session -Headers @{ "Content-Type" = "application/json"; Origin = $base } `
  -Body $body

Write-Output "login ok: $($login.user.email)"

function Get-Json([string]$path) {
  $r = Invoke-WebRequest -Uri "$base$path" -WebSession $session -UseBasicParsing
  return $r.Content
}

function Assert-Contains($content, $needle, $label) {
  if ($content -notmatch $needle) { throw "FAIL ${label}: expected '$needle' in $content" }
  Write-Output "ok: $label"
}

$all = Get-Json "/api/media"
Assert-Contains $all "seed-" "list returns seeded items"

$list = $all | ConvertFrom-Json
if ($list.total -ne 6) { throw "FAIL total=$($list.total) (trash excluded)" }
Write-Output "ok: total excludes trash (6 active)"

$photos = (Get-Json "/api/media?type=image") | ConvertFrom-Json
if ($photos.total -ne 5) { throw "FAIL photos=$($photos.total)" }
Write-Output "ok: type=image -> 5"

$videos = (Get-Json "/api/media?type=video") | ConvertFrom-Json
if ($videos.total -ne 1) { throw "FAIL videos=$($videos.total)" }
Write-Output "ok: type=video -> 1"

$favs = (Get-Json "/api/media?favorite=true") | ConvertFrom-Json
if ($favs.total -ne 1) { throw "FAIL favorites=$($favs.total)" }
Write-Output "ok: favorite=true -> 1"

$search = (Get-Json "/api/media?search=vacation") | ConvertFrom-Json
if ($search.total -ne 3) { throw "FAIL search=$($search.total)" }
Write-Output "ok: search=vacation -> 3 (regex, case-insensitive, prefix unanchored)"

$formats = (Get-Json "/api/media?formats=jpg,png") | ConvertFrom-Json
if ($formats.total -ne 4) { throw "FAIL formats=$($formats.total)" }
Write-Output "ok: formats=jpg,png -> 4"

$dateR = (Get-Json "/api/media?dateFrom=2026-08-01T00:00:00.000Z") | ConvertFrom-Json
if ($dateR.total -lt 1) { throw "FAIL dateFrom" }
Write-Output "ok: dateFrom since 2026-08-01 -> $($dateR.total)"

$sorted = (Get-Json "/api/media?sort=size-desc") | ConvertFrom-Json
if ($sorted.items[0].size -lt $sorted.items[1].size) { throw "FAIL sort=size-desc" }
Write-Output "ok: sort=size-desc"

$pg1 = (Get-Json "/api/media?limit=2&page=1") | ConvertFrom-Json
$pg2 = (Get-Json "/api/media?limit=2&page=2") | ConvertFrom-Json
if ($pg1.items.Count -ne 2 -or $pg2.items.Count -ne 2) { throw "FAIL pagination counts" }
if ($pg1.hasMore -ne $true -or $pg2.hasMore -ne $true) { throw "FAIL hasMore" }
Write-Output "ok: pagination p1=$($pg1.items.Count) p2=$($pg2.items.Count) hasMore=$($pg1.hasMore)"

$newest = (Get-Json "/api/media?sort=newest&limit=1") | ConvertFrom-Json
Assert-Contains $newest.items[0].originalName "birthday_clip.mp4" "newest first = birthday_clip"

$thumb = $pg1.items[0].thumbnailUrl
if ($thumb -notmatch "cloudinary.com" -or ($thumb -notmatch "expires=" -and $thumb -notmatch "s--")) { throw "FAIL thumbnail not signed: $thumb" }
Write-Output "ok: thumbnails are signed cloudinary URLs"

$favId = $favs.items[0].id
$toggled = Invoke-RestMethod -Uri "$base/api/media/$favId/favorite" -Method Post -WebSession $session
if ($toggled.media.isFavorite -ne $false) { throw "FAIL toggle off" }
Write-Output "ok: favorite toggle off"
$toggled2 = Invoke-RestMethod -Uri "$base/api/media/$favId/favorite" -Method Post -WebSession $session
if ($toggled2.media.isFavorite -ne $true) { throw "FAIL toggle back on" }
Write-Output "ok: favorite toggle back on"

try {
  Invoke-WebRequest -Uri "$base/api/media" -UseBasicParsing | Out-Null
  throw "FAIL: unauthenticated request unexpectedly succeeded"
} catch {
  $status = [int]$_.Exception.Response.StatusCode
  if ($status -ne 401) { throw "FAIL unauth status=$status" }
}
Write-Output "ok: unauthenticated -> 401"

Write-Output "ALL API TESTS PASSED"