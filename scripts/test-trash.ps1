$ErrorActionPreference = "Stop"
$base = "http://localhost:3000"
$ids = Get-Content "$env:TEMP\opencode\trash-test-ids.json" -Raw | ConvertFrom-Json

function Get-TestUserSession {
  $s = New-Object Microsoft.PowerShell.Commands.WebRequestSession
  Invoke-RestMethod -Uri "$base/api/auth/sign-in/email" -Method Post `
    -WebSession $s -Headers @{ "Content-Type" = "application/json"; Origin = $base } `
    -Body '{"email":"test@mediavault.dev","password":"password123"}' | Out-Null
  return $s
}

function Get-StorageUsed($session) {
  $me = Invoke-RestMethod -Uri "$base/api/auth/me" -WebSession $session
  return $me.user.storageUsed
}

function Assert-True($cond, $label) {
  if (-not $cond) { throw "FAIL: $label" }
  Write-Output "ok: $label"
}

$session = Get-TestUserSession
$storageBefore = Get-StorageUsed $session

# --- List: 3 pre-trashed items; expired one must be purged by retention sweep.
$trash = (Invoke-RestMethod -Uri "$base/api/trash" -WebSession $session)
Assert-True ($trash.total -eq 3) "trash lists exactly 3 (expired auto-purged, active not trashed yet)"
Assert-True ($trash.items.originalName -notcontains "expired_pic.jpg") "retention purge removed 40-day-old item"
$names = @($trash.items.originalName)
$thumb = $trash.items[0].thumbnailUrl
Assert-True ($thumb -match "cloudinary.com" -and $thumb -match "s--") "trash thumbnails are fresh signed URLs"

$t1 = ($ids.ids | Where-Object { $_.originalName -eq "trash_pic.png" }).id
$t2 = ($ids.ids | Where-Object { $_.originalName -eq "keep_pic.jpg" }).id
$active = ($ids.ids | Where-Object { $_.originalName -eq "active_doc.jpg" }).id

# --- Pagination.
$p1 = Invoke-RestMethod -Uri "$base/api/trash?limit=2&page=1" -WebSession $session
$p2 = Invoke-RestMethod -Uri "$base/api/trash?limit=2&page=2" -WebSession $session
Assert-True ($p1.items.Count -eq 2 -and $p2.items.Count -eq 1 -and $p1.hasMore -and -not $p2.hasMore) "trash pagination pages 2+1, hasMore flags"

# --- Soft delete via media API lands in trash, frees storage.
$size5k = 5 * 1024
$size10k = 10 * 1024
$afterTrash = Invoke-RestMethod -Uri "$base/api/media/$active" -Method Delete -WebSession $session
Assert-True ($afterTrash.deleted -eq $true) "soft delete API ok"
$trash2 = Invoke-RestMethod -Uri "$base/api/trash" -WebSession $session
Assert-True ($trash2.total -eq 4) "soft-deleted item appears in trash"
$storageAfterTrash = Get-StorageUsed $session
Assert-True (($storageBefore - $storageAfterTrash) -eq $size5k) "storageUsed decreased by soft-deleted size"

# --- Foreign user cannot see/restore/delete test user's trash.
$foreign = New-Object Microsoft.PowerShell.Commands.WebRequestSession
try {
  Invoke-RestMethod -Uri "$base/api/auth/sign-up/email" -Method Post `
    -WebSession $foreign -Headers @{ "Content-Type" = "application/json"; Origin = $base } `
    -Body '{"name":"Foreign","email":"foreign@trash.test","password":"password123"}' | Out-Null
} catch {
  # Already registered by an earlier run — fine, as long as we can sign in.
  Invoke-RestMethod -Uri "$base/api/auth/sign-in/email" -Method Post `
    -WebSession $foreign -Headers @{ "Content-Type" = "application/json"; Origin = $base } `
    -Body '{"email":"foreign@trash.test","password":"password123"}' | Out-Null
}
$foreignTrash = Invoke-RestMethod -Uri "$base/api/trash" -WebSession $foreign
Assert-True ($foreignTrash.total -eq 0) "foreign user sees empty trash"

$statusRestore = 0
try { Invoke-WebRequest -Uri "$base/api/trash/$t1/restore" -Method Post -WebSession $foreign -UseBasicParsing | Out-Null } catch { $statusRestore = [int]$_.Exception.Response.StatusCode }
Assert-True ($statusRestore -eq 404) "foreign restore -> 404 (no existence leak)"
$statusDel = 0
try { Invoke-WebRequest -Uri "$base/api/trash/$t1" -Method Delete -WebSession $foreign -UseBasicParsing | Out-Null } catch { $statusDel = [int]$_.Exception.Response.StatusCode }
Assert-True ($statusDel -eq 404) "foreign permanent delete -> 404"

# --- Restore: back in gallery, storage re-added.
$restored = Invoke-RestMethod -Uri "$base/api/trash/$t1/restore" -Method Post -WebSession $session
Assert-True ($restored.restored -eq $true) "restore API ok"
$gallery = Invoke-RestMethod -Uri "$base/api/media?search=trash_pic" -WebSession $session
Assert-True ($gallery.total -eq 1) "restored item visible in gallery"
$trash3 = Invoke-RestMethod -Uri "$base/api/trash" -WebSession $session
Assert-True ($trash3.total -eq 3) "restored item gone from trash (clip+keep+active remain)"
$storageAfterRestore = Get-StorageUsed $session
Assert-True (($storageAfterRestore - $storageAfterTrash) -eq $size10k) "storageUsed re-added on restore (10 KB item)"

# --- Permanent delete removes everything (active is already in trash).
Invoke-WebRequest -Uri "$base/api/trash/$active" -Method Delete -WebSession $session -UseBasicParsing | Out-Null
$trash4 = Invoke-RestMethod -Uri "$base/api/trash" -WebSession $session
Assert-True ($trash4.total -eq 2) "permanent delete removes item from trash"
$stray = Invoke-RestMethod -Uri "$base/api/media?search=active_doc" -WebSession $session
Assert-True ($stray.total -eq 0) "permanently deleted item not in gallery"

# --- Empty trash.
$emptied = Invoke-RestMethod -Uri "$base/api/trash/empty" -Method Post -WebSession $session
Assert-True ($emptied.deleted -eq 2) "empty trash deleted 2 items"
$trash5 = Invoke-RestMethod -Uri "$base/api/trash" -WebSession $session
Assert-True ($trash5.total -eq 0) "trash fully empty"

# --- Unauthenticated -> 401.
$statusUnauth = 0
try { Invoke-WebRequest -Uri "$base/api/trash" -UseBasicParsing | Out-Null } catch { $statusUnauth = [int]$_.Exception.Response.StatusCode }
Assert-True ($statusUnauth -eq 401) "unauthenticated trash -> 401"

Write-Output "ALL TRASH TESTS PASSED (storage before=$storageBefore after=$storageAfterRestore)"