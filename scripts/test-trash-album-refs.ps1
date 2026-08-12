$ErrorActionPreference = "Stop"
$base = "http://localhost:3000"
$ids = Get-Content "$env:TEMP\opencode\trash-test-ids.json" -Raw | ConvertFrom-Json
$t1 = ($ids.ids | Where-Object { $_.originalName -eq "trash_pic.png" }).id

$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
Invoke-RestMethod -Uri "$base/api/auth/sign-in/email" -Method Post `
  -WebSession $session -Headers @{ "Content-Type" = "application/json"; Origin = $base } `
  -Body '{"email":"test@mediavault.dev","password":"password123"}' | Out-Null

$album = Invoke-RestMethod -Uri "$base/api/albums" -Method Post -WebSession $session `
  -Headers @{ "Content-Type" = "application/json" } `
  -Body '{"name":"trash-album-check","description":"temp"}'
$aid = $album.album.id

$added = Invoke-RestMethod -Uri "$base/api/albums/$aid/media" -Method Post -WebSession $session `
  -Headers @{ "Content-Type" = "application/json" } `
  -Body (@{ mediaIds = @($t1) } | ConvertTo-Json -Compress)
Write-Output "added to album: $($added.added)"

Invoke-WebRequest -Uri "$base/api/media/$t1" -Method Delete -WebSession $session -UseBasicParsing | Out-Null
Invoke-WebRequest -Uri "$base/api/trash/$t1" -Method Delete -WebSession $session -UseBasicParsing | Out-Null

$detail = Invoke-RestMethod -Uri "$base/api/albums/$aid" -WebSession $session
$count = $detail.album.itemCount
Write-Output "album itemCount after permanent delete (expect 0): $count"

if ($count -ne 0) { throw "FAIL: album membership not cleaned" }
Invoke-WebRequest -Uri "$base/api/albums/$aid" -Method Delete -WebSession $session -UseBasicParsing | Out-Null
Write-Output "ALBUM-REFS CLEANUP VERIFIED"