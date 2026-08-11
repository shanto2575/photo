$ErrorActionPreference = "Stop"
$base = "http://localhost:3000"
$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
Invoke-RestMethod -Uri "$base/api/auth/sign-in/email" -Method Post `
  -WebSession $session -Headers @{ "Content-Type" = "application/json"; Origin = $base } `
  -Body '{"email":"test@mediavault.dev","password":"password123"}' | Out-Null

foreach ($p in @("/dashboard", "/photos", "/videos")) {
  $r = Invoke-WebRequest -Uri "$base$p" -WebSession $session -UseBasicParsing
  $hasUpload = $r.Content -match "Drag &amp; drop files here"
  $hasGrid = $r.Content -match "No media yet|EmptyState|Upload your first"
  Write-Output "$p -> $($r.StatusCode) uploadManager=$hasUpload emptyState=$hasGrid"
}