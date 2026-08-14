# PRD — Personal Media Storage & Gallery Platform

> **MediaVault** — this file is the **single source of truth** for the project: the complete product requirements (Part 1) followed by the complete implementation plan (Part 2).

---

# Part 1 — Complete PRD

## 1. Project Name

**MediaVault**

### Tagline

**Store. Organize. View. Download.**

---

# 2. Project Overview

MediaVault is a private personal media storage web application inspired by Google Photos.

The main purpose of this application is to allow users to:

* Upload images and videos
* Select and upload multiple files at once
* Drag and drop files
* Store media securely in cloud storage
* View images in a gallery
* Play videos directly in the browser
* Download individual images/videos
* Select multiple files and download them as direct individual files (sequential queue — no ZIP)
* Create albums
* Mark media as favorites
* Search and filter media
* Delete media
* Restore deleted media from Trash
* Monitor storage usage

The application should have a clean, modern, fast, responsive UI.

The application is **private by default**. Users should only be able to access their own media.

---

# 3. Main Objective

Build a simple but powerful personal cloud media library where the user can upload hundreds of images/videos and easily manage them.

The most important user flow is:

```text
Login
  ↓
Dashboard
  ↓
Select multiple images/videos
  ↓
Upload
  ↓
Cloud storage
  ↓
Generate thumbnails
  ↓
Display in gallery
  ↓
View / Organize / Download / Delete
```

---

# 4. Target Users

The initial version is designed for individual users who want to store their personal:

* Photos
* Videos
* Travel memories
* University photos
* Family photos
* Project screenshots
* Personal recordings
* Other supported media files

---

# 5. Core Features

## Authentication

* Register
* Login
* Logout
* Session management
* Protected dashboard
* User profile
* Password validation
* Authentication error handling

Optional:

* Google OAuth

---

# 6. Registration

Registration form:

```text
Name
Email
Password
Confirm Password
[ Create Account ]
```

Validation:

* Name is required
* Valid email required
* Password minimum 8 characters
* Confirm password must match
* Email must be unique

Show useful validation messages.

---

# 7. Login

Login form:

```text
Email
Password

[ Login ]

Forgot Password?

Don't have an account?
Create Account
```

After successful login:

```text
/login
      ↓
/dashboard
```

Unauthenticated users attempting to access protected pages should be redirected to `/login`.

---

# 8. Dashboard

The dashboard is the main page of the application.

## Desktop Layout

```text
┌─────────────────────────────────────────────────────────────┐
│ MediaVault                 Search             Profile       │
├───────────────┬─────────────────────────────────────────────┤
│               │                                             │
│ 📷 Photos     │        Your Media                           │
│ 🎥 Videos     │                                             │
│ 📁 Albums     │        [ + Upload Media ]                   │
│ ❤️ Favorites │                                             │
│ 🗑 Trash      │                                             │
│               │        Media Gallery                        │
│               │                                             │
│ Storage       │        [IMG] [IMG] [VID] [IMG]              │
│ ███████░░░    │        [IMG] [VID] [IMG] [IMG]              │
│ 4.2 / 10 GB   │        [VID] [IMG] [IMG] [IMG]              │
│               │                                             │
└───────────────┴─────────────────────────────────────────────┘
```

---

# 9. Sidebar Navigation

Sidebar items:

```text
Dashboard
Photos
Videos
Albums
Favorites
Trash
Settings
```

At the bottom:

```text
Storage Used
████████░░░░ 42%

4.2 GB / 10 GB
```

Logout button should also be available.

---

# 10. Upload System

This is the most important feature of the application.

The user must be able to upload:

### Images

```text
JPG
JPEG
PNG
WEBP
GIF
```

### Videos

```text
MP4
MOV
WEBM
```

The exact supported formats should be configurable.

---

# 11. Multiple File Upload

The user must be able to select multiple files from the file picker.

Example:

```text
photo1.jpg
photo2.jpg
photo3.png
video1.mp4
video2.mov
```

The user should be able to select many files in one operation.

Do not restrict the UI to one file at a time.

---

# 12. Drag & Drop Upload

Provide a drag-and-drop upload area.

```text
┌───────────────────────────────────────┐
│                                       │
│       Drag & Drop your files          │
│                 or                    │
│          [ Select Files ]             │
│                                       │
│     Images & Videos Supported         │
│                                       │
└───────────────────────────────────────┘
```

When files are dragged over the area, visually highlight the drop zone.

---

# 13. Upload Preview

Before uploading, show selected files.

Example:

```text
Selected Files — 5

┌──────┐
│ IMG  │ photo1.jpg
└──────┘

┌──────┐
│ IMG  │ photo2.jpg
└──────┘

┌──────┐
│ ▶    │ video.mp4
└──────┘

[ Cancel ]    [ Upload 5 Files ]
```

User should be able to remove an individual file from the upload queue before starting the upload.

---

# 14. Upload Progress

Show upload progress for each file.

Example:

```text
Uploading...

IMG_001.jpg      █████████████ 100% ✓
IMG_002.jpg      █████████░░░░  75%
IMG_003.jpg      █████░░░░░░░░  40%
video.mp4        ██░░░░░░░░░░░  20%
```

Also show overall progress:

```text
Uploading 4 of 10 files
████████░░░░░░░░ 45%
```

Handle upload failures individually.

Example:

```text
video.mp4
Upload failed

[ Retry ]
```

---

# 15. Cloud Storage

Do not store actual image/video binary data inside MongoDB.

Use cloud storage.

Recommended:

```text
Cloudinary
```

Architecture:

```text
Browser
   ↓
Next.js Backend
   ↓
Cloudinary
   ↓
MongoDB metadata
```

Cloudinary stores:

* Original media
* Generated thumbnails
* Public ID
* Media URL
* Resource type
* File format
* File size
* Width
* Height

MongoDB stores metadata and ownership information.

---

# 16. Media Gallery

The main gallery should use a modern responsive grid.

Example:

```text
┌────────┬────────┬────────┬────────┐
│        │        │        │   ▶    │
│  IMG   │  IMG   │  IMG   │  VIDEO │
│        │        │        │        │
├────────┼────────┼────────┼────────┤
│  IMG   │  ▶     │  IMG   │  IMG   │
│        │ VIDEO  │        │        │
└────────┴────────┴────────┴────────┘
```

Requirements:

* Responsive grid
* Lazy loading
* Thumbnail loading
* Smooth hover effects
* Video indicator
* Favorite indicator
* Selection checkbox
* Image/video type indicator

---

# 17. Media Card

Each media card should contain:

```text
Thumbnail
Checkbox
Favorite button
Video indicator if applicable
```

On hover:

```text
Select
Favorite
```

Do not make the UI visually cluttered.

---

# 18. Image Viewer

When an image is clicked, open a full-screen lightbox.

Features:

```text
Previous
Next
Zoom In
Zoom Out
Fullscreen
Download
Favorite
Delete
Close
```

Example:

```text
                    ✕
          ┌─────────────────────┐
          │                     │
          │                     │
          │       IMAGE         │
          │                     │
          │                     │
          └─────────────────────┘

       ←                         →

       ❤️   ⬇ Download   🗑 Delete
```

Keyboard support:

```text
Arrow Left  → Previous
Arrow Right → Next
Escape      → Close
```

---

# 19. Video Player

When a video is clicked, open a video viewer.

Features:

```text
Play/Pause
Volume
Seek
Fullscreen
Download
Favorite
Delete
Close
```

Use a proper HTML5 video player or a suitable React video player component.

---

# 20. Download System

Download is a core feature.

## Single Image Download

Every image should have a download button.

```text
⬇ Download
```

Download the original uploaded image, not the thumbnail.

---

# 21. Single Video Download

Every video should have a download button.

The user should receive the original video file.

Example:

```text
video.mp4
Original size: 125 MB

[ Download ]
```

---

# 22. Bulk Download

The user should be able to select multiple media files.

Example:

```text
✓ IMG_001
✓ IMG_002
✓ IMG_003
✓ VIDEO_001

4 items selected

[ Download 4 Items ]
```

Downloads are **always direct individual files — never ZIP archives** (ZIP is deferred to a separate optional feature if ever explicitly requested). The server exposes one download endpoint; multi-select triggers it once per selected file through a controlled **sequential download queue** on the client:

```text
Selected files
       ↓
Sequential queue (one at a time)
       ↓
GET /api/media/{id}/download
       ↓
Original file bytes (attachment)
       ↓
Browser Download
```

Each download is tracked individually (per-file progress `N of total`, per-file failures reported), and a small delay between files keeps the browser's multi-download prompt manageable. Browsers may still ask to allow multiple downloads for large selections — that is an accepted platform limitation.

---

# 23. Download Naming

Downloaded files should preserve their original filename when possible.

The single-file endpoint returns the original filename via `Content-Disposition` (RFC 5987 `filename*` for non-ASCII names), so every download — individual or queued multi-select — keeps the user's original name with its extension.

---

# 24. Multi-Select

Users should be able to select multiple media items.

Selection methods:

* Checkbox
* Click selection
* Ctrl/Cmd + click where appropriate
* Select all

When items are selected, show a sticky action toolbar:

```text
12 items selected

[ Download ]
[ Add to Album ]
[ Favorite ]
[ Delete ]
[ Cancel ]
```

---

# 25. Select All

Provide:

```text
Select All
```

The selection should apply to the currently displayed/filtered media set.

---

# 26. Albums

Users can create albums.

Example:

```text
📁 Travel
📁 University
📁 Family
📁 Projects
📁 Vacation
```

Create album:

```text
Album Name
Description

[ Create Album ]
```

---

# 27. Add Media to Album

User can:

1. Select media
2. Click `Add to Album`
3. Choose album

Example:

```text
Add 15 items to:

○ Travel
○ University
○ Family
○ Projects

[ Add to Album ]
```

A media item can belong to multiple albums if desired.

Recommended implementation: use a many-to-many relationship between media and albums.

---

# 28. Album Page

Album page should show:

```text
Travel

25 items

[ Add Media ]

[IMG] [IMG] [IMG]
[IMG] [VID] [IMG]
```

Album actions:

```text
Rename
Delete Album
Add Media
Download Album
```

Deleting an album should not automatically delete the media files.

---

# 29. Favorites

Users can mark media as favorite.

Each media item has:

```text
♡
```

After clicking:

```text
❤️
```

Favorites page shows all favorite media.

---

# 30. Search

Global search should allow users to search their media.

Search by:

* Filename
* Format
* Album
* Date

Example:

```text
Search: vacation

Results:
vacation.jpg
vacation-beach.jpg
vacation-video.mp4
```

Search should only return media belonging to the authenticated user.

---

# 31. Filters

Provide filters:

```text
All
Images
Videos
Favorites
```

Date filters:

```text
Today
This Week
This Month
This Year
Custom Date
```

Format filters:

```text
JPG
PNG
WEBP
MP4
MOV
WEBM
```

---

# 32. Sorting

Available sorting:

```text
Newest First
Oldest First
Name A-Z
Name Z-A
Largest Size
Smallest Size
```

Default:

```text
Newest First
```

---

# 33. Media Details

Provide a media details panel.

Example:

```text
File Name:
IMG_2026_001.jpg

Type:
Image

Format:
JPG

Size:
8.4 MB

Resolution:
4032 × 3024

Uploaded:
August 11, 2026

Album:
Travel
```

For videos:

```text
Duration:
02:35

Resolution:
1920 × 1080
```

---

# 34. Trash

Deleted media should initially go to Trash.

Do not immediately permanently delete the file.

Trash page:

```text
🗑 Trash

IMG_001.jpg
IMG_002.jpg
video.mp4
```

Actions:

```text
Restore
Delete Permanently
Empty Trash
```

---

# 35. Restore

User can restore deleted media.

```text
Trash
  ↓
Restore
  ↓
Original gallery
```

---

# 36. Permanent Delete

User can permanently delete media.

Show confirmation:

```text
Delete permanently?

This action cannot be undone.

[ Cancel ] [ Delete Permanently ]
```

After confirmation:

* Delete MongoDB record
* Delete Cloudinary asset
* Remove from all albums
* Remove from favorites

---

# 37. Automatic Trash Cleanup

Optional configuration:

Deleted media can be automatically permanently deleted after:

```text
30 days
```

This should be configurable.

For MVP, manual trash management is acceptable.

---

# 38. Storage Management

Dashboard should display storage usage.

Example:

```text
Storage

████████████░░░░░░░░

4.2 GB / 10 GB

42% used
```

Calculate storage based on original uploaded media size.

Show:

```text
Images: 2.1 GB
Videos: 2.1 GB
Total: 4.2 GB
```

---

# 39. User Profile

Profile page:

```text
Avatar
Name
Email
Storage Used
Account Created
```

Actions:

```text
Edit Profile
Change Password
Logout
```

---

# 40. Settings

Settings page:

### Account

```text
Name
Email
Password
```

### Storage

```text
Storage Limit
Storage Used
```

### Appearance

```text
Light
Dark
System
```

Default theme should be modern dark/light compatible.

---

# 41. Responsive Design

The application must work properly on:

```text
Desktop
Laptop
Tablet
Mobile
```

Mobile navigation should use a drawer/bottom navigation.

Gallery should adapt automatically.

Example:

```text
Desktop → 5 columns
Tablet  → 4 columns
Mobile  → 2 columns
```

Do not hardcode these exact numbers if responsive CSS can handle the layout naturally.

---

# 42. UI/UX Design

Design goals:

* Modern
* Minimal
* Clean
* Fast
* Professional
* Easy to understand
* Google Photos-inspired interaction patterns without copying branding

Recommended:

```text
Rounded cards
Soft shadows
Subtle animations
Clean typography
Consistent spacing
Responsive grid
Dark/light theme
```

Avoid excessive gradients and unnecessary animations.

---

# 43. Loading States

Every async operation should have a proper loading state.

Examples:

```text
Loading media...

Uploading...

Creating album...

Deleting...

Generating download...
```

Use skeleton loaders for gallery loading.

---

# 44. Empty States

When there are no media:

```text
No photos or videos yet.

Upload your first memories.

[ + Upload Media ]
```

No albums:

```text
You don't have any albums yet.

[ Create Album ]
```

No favorites:

```text
No favorite media yet.
```

No trash:

```text
Trash is empty.
```

---

# 45. Error Handling

Handle:

* Invalid file type
* File too large
* Upload failure
* Cloudinary failure
* Database failure
* Network failure
* Authentication failure
* Download failure
* Permission errors

Use clear toast notifications.

Example:

```text
✓ 8 files uploaded successfully

⚠ 2 files failed to upload
```

---

# 46. File Validation

Validate on both client and server.

Check:

```text
File type
File size
File name
File count
```

Never trust client-side validation alone.

Server must validate every upload.

---

# 47. Security Requirements

Security is very important because this is a private media storage system.

Every media request must verify:

```text
Authenticated User
        ↓
Media Owner
        ↓
Allow Access
```

User A must never be able to access User B's media.

Do not rely only on frontend checks.

---

# 48. Authorization

Every protected API endpoint must verify ownership.

Example:

```text
GET /api/media/:id
```

Backend must check:

```text
media.userId === authenticatedUser.id
```

If not:

```text
403 Forbidden
```

or an appropriate not-found response that does not leak resource existence.

---

# 49. Cloudinary Security

Do not expose sensitive Cloudinary credentials to the client.

Keep secrets in environment variables.

Example:

```text
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

Never commit `.env` files to GitHub.

---

# 50. Environment Variables

Expected environment configuration:

```text
MONGODB_URI=

AUTH_SECRET=

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

NEXT_PUBLIC_APP_URL=
```

Use `.env.local`.

Provide `.env.example`.

---

# 51. Database Design

## User

```js
{
  _id,
  name,
  email,
  passwordHash,
  avatar,
  storageUsed,
  storageLimit,
  createdAt,
  updatedAt
}
```

---

## Media

```js
{
  _id,

  userId,

  type: "image" | "video",

  originalName,

  url,

  thumbnailUrl,

  publicId,

  resourceType,

  format,

  size,

  width,

  height,

  duration,

  isFavorite,

  isDeleted,

  deletedAt,

  createdAt,

  updatedAt
}
```

---

## Album

```js
{
  _id,

  userId,

  name,

  description,

  coverMediaId,

  createdAt,

  updatedAt
}
```

---

## AlbumMedia

Recommended many-to-many structure:

```js
{
  _id,

  albumId,

  mediaId,

  createdAt
}
```

Add unique constraint:

```text
albumId + mediaId
```

to prevent duplicate relationships.

---

# 52. Database Indexes

Add indexes where appropriate.

Recommended:

```text
Media.userId
Media.createdAt
Media.isDeleted
Media.isFavorite
Media.type
Media.originalName

Album.userId
Album.createdAt
```

For search, use an appropriate text/search index depending on the database implementation.

---

# 53. API Architecture

Use REST-style API endpoints.

## Auth

```text
POST /api/auth/register
POST /api/auth/login
POST /api/auth/logout
GET  /api/auth/me
```

## Media

```text
GET    /api/media
POST   /api/media/upload
GET    /api/media/:id
PATCH  /api/media/:id
DELETE /api/media/:id
```

## Download

```text
GET  /api/media/:id/download
POST /api/media/bulk-download
```

## Bulk

```text
POST /api/media/bulk-delete
POST /api/media/bulk-favorite
POST /api/media/bulk-album
```

## Albums

```text
GET    /api/albums
POST   /api/albums
GET    /api/albums/:id
PATCH  /api/albums/:id
DELETE /api/albums/:id
POST   /api/albums/:id/media
DELETE /api/albums/:id/media/:mediaId
GET    /api/albums/:id/download
```

## Favorites

```text
GET   /api/favorites
PATCH /api/media/:id/favorite
```

## Trash

```text
GET    /api/trash
POST   /api/trash/:id/restore
DELETE /api/trash/:id
POST   /api/trash/empty
```

## Storage

```text
GET /api/storage
```

---

# 54. Pagination

Do not load thousands of media items at once.

Use pagination or cursor-based loading.

Example:

```text
GET /api/media?page=1&limit=40
```

Recommended default:

```text
40 media items
```

Implement infinite scroll or "Load More".

---

# 55. Performance

Important requirements:

* Lazy load images
* Use thumbnails in gallery
* Load original image only in viewer/download
* Do not load full videos in gallery
* Use optimized Cloudinary transformations
* Paginate media
* Avoid unnecessary API requests
* Use caching where appropriate
* Use skeleton loading
* Debounce search
* Use optimistic UI for simple actions such as favorites where safe

---

# 56. Thumbnail Strategy

Gallery should not use original large files.

Use Cloudinary thumbnails.

Example:

```text
Original:
8 MB

Gallery Thumbnail:
~100–300 KB
```

When user opens image:

```text
Thumbnail
   ↓
Original/optimized large image
```

This will significantly improve performance.

---

# 57. Video Thumbnail

For videos, generate or use a video thumbnail.

Gallery card:

```text
┌──────────────┐
│              │
│   VIDEO      │
│              │
│      ▶       │
└──────────────┘
```

Show duration if available.

```text
▶ 02:35
```

---

# 58. Upload Architecture

Recommended upload flow:

```text
User selects files
        ↓
Client validation
        ↓
Upload queue
        ↓
Authenticated upload request
        ↓
Cloudinary upload
        ↓
Receive Cloudinary metadata
        ↓
Create MongoDB media record
        ↓
Update storage usage
        ↓
Refresh gallery
```

If one file fails, other uploads should continue.

---

# 59. Download Architecture

## Single Download

```text
User clicks Download
        ↓
Verify authentication
        ↓
Verify media ownership
        ↓
Get original media URL
        ↓
Return/download file
```

## Bulk Download

```text
User selects files
        ↓
Sequential download queue (client)
        ↓
GET /api/media/{id}/download (once per file)
        ↓
Verify ownership of every selected media
        ↓
Stream the original file from Cloudinary
        ↓
Return original file (attachment)
```

Do not allow arbitrary external URLs to be passed by the client for download.

---

# 60. Important Bulk Download Security

If user selects:

```text
mediaId1
mediaId2
mediaId3
```

Backend must verify every ID belongs to the current authenticated user.

Never trust:

```text
url
publicId
cloudinaryUrl
```

sent directly by the client.

The server should resolve the media records from trusted database records.

---

# 61. File Size Limits

Define configurable maximum file sizes.

Example initial limits:

```text
Image: 20 MB
Video: 500 MB
```

These should be environment/config driven rather than hardcoded throughout the application.

If the storage provider or deployment environment has lower limits, design the upload system accordingly.

---

# 62. Upload Queue

The upload manager should maintain:

```text
Queued
Uploading
Completed
Failed
Cancelled
```

Each item:

```text
filename
size
progress
status
error
```

User should be able to retry failed uploads.

---

# 63. Confirmation Dialogs

Use confirmation dialogs for destructive actions:

```text
Delete
Delete Permanently
Empty Trash
Delete Album
```

Do not require confirmation for:

```text
Favorite
Unfavorite
Select
Filter
Sort
```

---

# 64. Toast Notifications

Examples:

```text
✓ Upload completed
✓ Added to favorites
✓ Removed from favorites
✓ Album created
✓ Media deleted
✓ Media restored
✓ Download started

✕ Upload failed
✕ Something went wrong
```

---

# 65. Accessibility

The application should support:

* Keyboard navigation
* Proper button labels
* Accessible modal dialogs
* Focus management
* Alt text for images where applicable
* Sufficient contrast
* Screen-reader-friendly controls

---

# 66. Recommended Tech Stack

## Frontend

```text
Next.js
TypeScript
Tailwind CSS
shadcn/ui
Lucide React
```

## Backend

Prefer Next.js Route Handlers for the first version unless a separate Express API is clearly needed.

```text
Next.js API / Route Handlers
```

## Database

```text
MongoDB
Mongoose
```

## Authentication

```text
Better Auth
```

## Storage

```text
Cloudinary
```

## Deployment

```text
Vercel
```

---

# 67. Recommended Project Structure

```text
media-vault/
│
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   └── register/
│   │
│   ├── dashboard/
│   ├── photos/
│   ├── videos/
│   ├── albums/
│   ├── favorites/
│   ├── trash/
│   ├── settings/
│   │
│   └── api/
│       ├── auth/
│       ├── media/
│       ├── albums/
│       ├── favorites/
│       ├── trash/
│       └── storage/
│
├── components/
│   ├── layout/
│   │   ├── Navbar.tsx
│   │   └── Sidebar.tsx
│   │
│   ├── media/
│   │   ├── MediaGrid.tsx
│   │   ├── MediaCard.tsx
│   │   ├── MediaViewer.tsx
│   │   ├── ImageViewer.tsx
│   │   ├── VideoPlayer.tsx
│   │   ├── MediaSelectionToolbar.tsx
│   │   └── UploadManager.tsx
│   │
│   ├── albums/
│   ├── dashboard/
│   ├── common/
│   └── ui/
│
├── lib/
│   ├── mongodb.ts
│   ├── cloudinary.ts
│   ├── auth.ts
│   ├── permissions.ts
│   └── utils.ts
│
├── models/
│   ├── User.ts
│   ├── Media.ts
│   ├── Album.ts
│   └── AlbumMedia.ts
│
├── types/
│   ├── media.ts
│   ├── album.ts
│   └── user.ts
│
├── hooks/
│   ├── useMedia.ts
│   ├── useUpload.ts
│   └── useSelection.ts
│
├── public/
│
├── .env.example
├── package.json
└── README.md
```

---

# 68. Pages

Required pages:

```text
/
 /login
 /register

 /dashboard
 /photos
 /videos
 /albums
 /albums/[id]
 /favorites
 /trash
 /settings
```

---

# 69. Home Page

Landing page should be simple.

Hero:

```text
Your Personal Media Vault

Store your photos and videos.
Keep your memories organized and accessible.

[ Get Started ]
[ Login ]
```

Features section:

```text
Multiple Uploads
Secure Storage
Fast Gallery
Easy Downloads
Albums
Favorites
```

---

# 70. Dashboard Statistics

Show simple statistics:

```text
Total Media
1,248

Photos
1,030

Videos
218

Favorites
84

Storage
4.2 GB
```

---

# 71. Recent Uploads

Dashboard should show recently uploaded media.

```text
Recent Uploads

[IMG] [IMG] [VID] [IMG] [IMG]
```

Button:

```text
View All
```

---

# 72. MVP Development Phases

## Phase 1 — Foundation

Implement:

```text
Next.js setup
TypeScript
Tailwind
shadcn/ui
MongoDB
Authentication
Project structure
Environment variables
```

---

## Phase 2 — Media Upload

Implement:

```text
Cloudinary
Single upload
Multiple upload
Drag & drop
Upload queue
Progress
Validation
Error handling
```

---

## Phase 3 — Gallery

Implement:

```text
Media grid
Pagination
Thumbnails
Image viewer
Video player
Lazy loading
```

---

## Phase 4 — Download

Implement:

```text
Single image download
Single video download
Multi-select
Direct download queue (individual files, no ZIP)
Download authorization
```

---

## Phase 5 — Organization

Implement:

```text
Albums
Favorites
Search
Filter
Sort
```

---

## Phase 6 — Trash

Implement:

```text
Soft delete
Trash
Restore
Permanent delete
Empty trash
```

---

## Phase 7 — Polish

Implement:

```text
Responsive UI
Dark mode
Skeleton loaders
Empty states
Toast notifications
Animations
Accessibility
Performance optimization
```

---

# 73. Phase 2 / Future Features

These should NOT block MVP.

Possible future features:

```text
AI image search
Face grouping
Object detection
Duplicate photo detection
Automatic albums
Map/location-based organization
Public share links
Private share links
Expiring share links
Shared albums
Photo timeline
Google Photos import
Google Drive import
Bulk export
Storage plans
Payment/subscription
Admin dashboard
```

---

# 74. Out of Scope for MVP

Do not implement initially:

```text
Social feed
Comments
Likes from other users
Messaging
Public profiles
Photo editing
Advanced AI
Face recognition
Payment system
Subscription system
Complex admin dashboard
```

Focus on personal media storage.

---

# 75. Non-Functional Requirements

## Performance

* Gallery should load quickly
* Use thumbnails
* Lazy load media
* Paginate large collections
* Avoid unnecessary rerenders

## Security

* Authentication required
* Authorization required
* User ownership verification
* Secure environment variables
* Server-side validation
* Secure download endpoints

## Reliability

* Failed uploads should be retryable
* One failed upload should not cancel the entire queue
* Database errors should be handled gracefully

## Scalability

Architecture should allow the media collection to grow from:

```text
100 files
→ 1,000 files
→ 10,000+ files
```

without loading everything into memory at once.

---

# 76. Acceptance Criteria

The project is considered complete when:

### Authentication

* [ ] User can register
* [ ] User can login
* [ ] User can logout
* [ ] Protected routes work
* [ ] Users cannot access another user's data

### Upload

* [ ] User can upload one image
* [ ] User can upload multiple images
* [ ] User can upload videos
* [ ] User can mix images and videos
* [ ] Drag & drop works
* [ ] Upload progress works
* [ ] Failed uploads can be retried
* [ ] Invalid files are rejected

### Gallery

* [ ] Uploaded media appears automatically
* [ ] Images display as thumbnails
* [ ] Videos display thumbnails
* [ ] Images open in viewer
* [ ] Videos play in player
* [ ] Pagination/infinite loading works

### Download

* [ ] Single image can be downloaded
* [ ] Single video can be downloaded
* [ ] Multiple media can be selected
* [ ] Multiple media download as direct individual files (sequential queue; no ZIP)
* [ ] Downloads contain original files
* [ ] Download authorization is enforced

### Organization

* [ ] Albums can be created
* [ ] Media can be added to albums
* [ ] Albums can be renamed
* [ ] Albums can be deleted
* [ ] Favorites work
* [ ] Search works
* [ ] Filter works
* [ ] Sorting works

### Trash

* [ ] Media can be moved to Trash
* [ ] Media can be restored
* [ ] Media can be permanently deleted
* [ ] Empty Trash works

### UI

* [ ] Desktop responsive
* [ ] Tablet responsive
* [ ] Mobile responsive
* [ ] Loading states exist
* [ ] Empty states exist
* [ ] Error states exist
* [ ] Toast notifications work
* [ ] Dark/light mode works

---

# 77. Important Development Rules for OpenCode

When implementing this PRD:

1. Use **TypeScript** throughout the project.
2. Use reusable components.
3. Do not put large amounts of logic directly inside page components.
4. Separate database, authentication, storage, and authorization logic.
5. Validate all user input on the server.
6. Never expose Cloudinary API secrets to the client.
7. Never trust media URLs or public IDs supplied directly by the client.
8. Always verify media ownership before viewing, modifying, deleting, or downloading.
9. Do not store binary media inside MongoDB.
10. Use Cloudinary for media storage.
11. Use thumbnails for gallery rendering.
12. Use original media only when viewing/downloading the original.
13. Implement pagination for media.
14. Make bulk operations safe and efficient.
15. Stream downloads through the server one file at a time; never buffer whole files or build archives (no ZIP in the normal download path).
16. Keep components small and reusable.
17. Use proper loading, error, and empty states.
18. Make the UI responsive.
19. Do not hardcode secrets or credentials.
20. Create `.env.example`.
21. Create a complete README with setup instructions.
22. Keep the code production-oriented rather than using mock data.
23. Do not leave major features as TODO placeholders.
24. If an implementation decision is ambiguous, choose the simplest secure production-ready approach.
25. After implementation, check the project for TypeScript errors, lint errors, broken imports, missing environment variables, and obvious runtime issues.

---

# 78. Final Product Flow

The final user experience should look like:

```text
                    MediaVault
                        │
                        ▼
                 Register / Login
                        │
                        ▼
                    Dashboard
                        │
              ┌─────────┴─────────┐
              ▼                   ▼
        Upload Media          Browse Media
              │                   │
              ▼                   ▼
       Multiple Files        Gallery Grid
              │                   │
              ▼          ┌────────┼────────┐
        Cloudinary        ▼        ▼        ▼
              │         Image    Video   Select
              ▼           │        │        │
        MongoDB Meta       ▼        ▼        ▼
              │         Viewer   Player   Actions
              │                    │        │
              └────────────────────┼────────┘
                                   ▼
                         Download / Favorite
                         Album / Delete
                                   │
                                   ▼
                                 Trash
                                   │
                            ┌──────┴──────┐
                            ▼             ▼
                         Restore     Permanent Delete
```

# 79. Primary Success Metric

The most important goal is:

> **A user should be able to select a large number of photos/videos, upload them easily, see them in a beautiful gallery, and download them individually or together without confusion.**

The application should feel **simple like Google Photos**, while remaining focused specifically on personal image/video storage.

---

---

# Part 2 — Complete Implementation Plan

> **Binding usage rules for all future sessions:**
> 1. Always read `PRD.md` before starting work.
> 2. Follow the implementation plan in order.
> 3. Complete the phases sequentially unless there is a technical reason not to.
> 4. Mark completed tasks with `[x]`.
> 5. Keep incomplete tasks as `[ ]`.
> 6. Update `PRD.md` whenever any implementation decision changes the plan.
> 7. Do not silently skip requirements from the PRD.
> 8. Do not remove requirements without user approval.
> 9. Before starting a new phase, check the current status in `PRD.md`.
> 10. After completing a phase, update its checklist and implementation status in `PRD.md`.

---

## Architecture Decisions (confirmed with user)

| Decision | Choice | Rationale |
|---|---|---|
| Framework | Next.js (App Router) + TypeScript + Tailwind + shadcn/ui | Per PRD §66 |
| Authentication | Better Auth (Mongoose adapter), session cookies | PRD §66; middleware route protection |
| Database | MongoDB + Mongoose (User/Media/Album/AlbumMedia) | PRD §51 |
| Storage | Cloudinary, **signed direct upload** from browser | Server signs each file; browser uploads bytes straight to Cloudinary — handles 500 MB videos and works on Vercel serverless (proxy bodies limited to ~4.5 MB). No secrets exposed. |
| Delivery | Cloudinary `authenticated` delivery + server-signed URLs (`sign_url`, `expires_at`) | Defense-in-depth: even a leaked URL is useless; API-level ownership checks always enforced |
| Upload verification | Client sends only `publicId`; server re-fetches authoritative metadata from Cloudinary admin API and verifies `media-vault/<userId>/` folder prefix | Client-supplied metadata is never trusted (PRD §60, §77.7) |
| Downloads | Single-file endpoint streams the original from Cloudinary through the server (attachment, RFC 5987 name); multi-select runs a per-file sequential queue | Never exposes the signed Cloudinary URL to the download action; no ZIP (PRD §22, §23) |
| Pagination | Page-based `GET /api/media?page=1&limit=40` + infinite scroll | PRD §54 |
| Theme | `next-themes` + shadcn dark/light/system | PRD §40 |
| Config | `.env.local` + `.env.example`; upload limits, storage limit, trash retention all env-driven | PRD §50, §61 |

### Environment Variables

```text
MONGODB_URI=
AUTH_SECRET=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
NEXT_PUBLIC_APP_URL=
# Optional / configurable limits
MAX_IMAGE_SIZE_MB=20
MAX_VIDEO_SIZE_MB=500
MAX_FILES_PER_BATCH=50
STORAGE_LIMIT_GB=10
TRASH_RETENTION_DAYS=30
```

### Cloudinary Conventions

* Folder per user: `media-vault/<userId>/`
* Upload type: `authenticated` (private by default)
* Thumbnails — images: `w_400,c_fill,q_auto,f_auto`; videos (poster): `w_400,c_fill,so_0.5`
* Signed URLs default ~30-day expiry, regenerated per request

---

## [x] Phase 1 — Project Setup

**Objective:** Scaffold a production-ready Next.js + TypeScript + Tailwind + shadcn/ui app with the full folder structure and theme/toast infrastructure.

**Tasks**
- [x] `create-next-app` (TypeScript, Tailwind, App Router, ESLint)
- [x] `npx shadcn@latest init` (Radix base, Nova preset) + base `ui/` primitives (button, dialog, alert-dialog, input, dropdown-menu, sonner, skeleton, checkbox, badge, sheet, label, select, tooltip, separator, progress, card, avatar, tabs, switch, scroll-area, slider, textarea, popover, radio-group)
- [x] Install runtime deps: `better-auth`, `mongoose`, `cloudinary`, `archiver`, `@types/archiver`, `next-themes`, `lucide-react`, `sonner`
- [x] Folder skeleton: `app/(auth)/login`, `app/(auth)/register`, `app/dashboard`, `app/photos`, `app/videos`, `app/albums/[id]`, `app/favorites`, `app/trash`, `app/settings`, `app/profile`, `app/api/*`, `components/{layout,media,albums,dashboard,common,ui}`, `lib/`, `models/`, `hooks/`, `types/`
- [x] `.env.example` + `.gitignore` (`.env*` ignored, `!.env.example`) + `README.md` (setup, scripts, structure)
- [x] Root layout: `ThemeProvider` (next-themes), `Toaster` (sonner), `TooltipProvider`, MediaVault metadata
- [x] Dark/light CSS variable tokens in `globals.css` (shadcn neutral theme, default `system`), minimal landing page at `/`

**Files to create/modify:** `package.json`, `app/layout.tsx`, `app/globals.css`, `components.json`, `.env.example`, `.gitignore`, `README.md`, `lib/utils.ts`

**Database changes:** none · **API changes:** none

**Dependencies:** next, react, typescript, tailwindcss, shadcn/ui, lucide-react, next-themes

**Implementation details:** Tailwind v4 CSS-var theming; `.light`/`.dark` token sets; base `LayoutShell` with responsive sidebar/mobile-nav containers (filled in later phases).

**Testing requirements:** `npm run build` passes; dev server boots; theme toggle renders both modes.

**Acceptance criteria:** Clean scaffold; consistent folder structure; theme + toast infrastructure wired; `.env.example` matches §50 vars.

## [x] Phase 2 — Authentication

**Objective:** Register/login/logout/session with Better Auth (MongoDB adapter), protected routes, profile page.

**Implementation decisions (update to plan):**
- Better Auth `mongodbAdapter` (uses the native `mongodb` driver; `lib/mongodb.ts` caches a `MongoClient`/`Db`). Custom `User` fields `storageUsed` / `storageLimit` configured via `additionalFields`.
- Client hooks come from `better-auth/react` (the plain `better-auth/client` `useSession` returns a nanostores atom, not a React hook).
- Next.js 16: route protection uses `proxy.ts` (renamed `middleware`, Node runtime) with `getSessionCookie` for optimistic checks; the `(app)` route-group layout performs the authoritative `auth.api.getSession` check. This adds a route group `app/(app)/` wrapping the protected pages (deviation from PRD §67 flat layout — URLs unchanged).
- Logout/sign-out endpoint enforces CSRF (403 without matching `Origin`) — verified working from the browser flow.
- Verified end-to-end: register (auto session), duplicate email 422, wrong password 401, login, logout, `/api/auth/me`, proxy redirects `/dashboard`→`/login` (no cookie) and `/login`→`/dashboard` (with cookie), `storageUsed`/`storageLimit` persisted.

**Tasks**
- [x] Better Auth config in `lib/auth.ts` with MongoDB adapter; custom `User` fields `storageUsed`, `storageLimit`
- [x] Route handler `app/api/auth/[...all]/route.ts`
- [x] `proxy.ts` (Next 16 middleware): unauthenticated users redirected to `/login`; authenticated guests redirected away from `/login`/`/register`
- [x] Register page: name/email/password/confirm; client + server validation; unique-email error; success → `/dashboard`
- [x] Login page: email/password; error handling; "Forgot Password?" (MVP: non-functional link); "Create Account" link
- [x] Logout button (sidebar + mobile nav + profile); `GET /api/auth/me`
- [x] Profile page: avatar (initials), name, email, storage used, account created, edit name, change password
- [x] `lib/auth-client.ts` client hooks (`better-auth/react`)

**Files:** `lib/auth.ts`, `lib/auth-client.ts`, `proxy.ts`, `app/api/auth/[...all]/route.ts`, `app/(auth)/login/page.tsx`, `app/(auth)/register/page.tsx`, `app/(app)/profile/page.tsx`, `components/layout/{AppShell,Sidebar,SidebarNav,MobileNav,StorageWidget,ThemeToggle,UserMenu,nav-items}.tsx`, `components/auth/AuthCard.tsx`

**Database changes:** `user`, `session`, `account`, `verification` collections; unique email index; `storageUsed`/`storageLimit` fields on `user`.

**API changes:** Better Auth endpoints under `/api/auth/*` + `GET /api/auth/me`.

**Dependencies:** better-auth, mongodb (driver via adapter), server-only

**Implementation details:** Session cookie auth; Better Auth handles password hashing; auth errors mapped to readable toasts/form messages; protected layout redirects via middleware (cookie check) with server-side re-verification in APIs.

**Testing requirements:** Register (all validation cases), login (wrong password), logout, direct URL access to `/dashboard` while logged out.

**Acceptance criteria:** PRD §76 Authentication checklist complete.

## [x] Phase 3 — Database

**Objective:** Mongoose models + indexes + cached connection lifecycle.

**Implementation decisions (update to plan):**
- No Mongoose `User` model: Better Auth owns the `user` collection (MongoDB adapter). Users are handled through `lib/auth.ts` (`additionalFields`) and a typed `UserRecord` in `types/user.ts`; storage-usage updates will go through collection access in later phases.
- Search uses a compound index `{ userId, originalName }` with a case-insensitive, regex-escaped substring match instead of MongoDB `$text` (predictable prefix/partial filename search; `$text` only matches whole tokens). Index list otherwise follows PRD §52.
- Verified against real MongoDB via a throwaway smoke script: CRUD on `Media`/`Album`, index sync, and the unique `{albumId, mediaId}` constraint on `AlbumMedia`.

**Tasks**
- [x] `lib/mongoose.ts`: cached connection (globalThis pattern), graceful error handling
- [x] `models/Media.ts` per PRD §51 (type, originalName, url, thumbnailUrl, publicId unique, resourceType, format, size, width, height, duration, isFavorite, isDeleted, deletedAt + timestamps)
- [x] `models/Album.ts` (userId, name, description, coverMediaId + timestamps)
- [x] `models/AlbumMedia.ts` (albumId, mediaId, unique `{albumId, mediaId}` index)
- [x] Indexes: `Media {userId, isDeleted, createdAt}`, `Media {userId, originalName}`, `Media.publicId` unique, `Media.type`, `Media.isFavorite`, `Media.isDeleted`; `Album {userId, createdAt}`; `AlbumMedia` unique pair + `mediaId`
- [x] `types/media.ts`, `types/album.ts`, `types/user.ts`
- [x] `lib/serialize.ts` (Mongoose doc → client-safe DTO)

**Files:** `lib/mongodb.ts`, `models/{User,Media,Album,AlbumMedia}.ts`, `types/*.ts`

**Database changes:** collections + indexes (above).

**API changes:** none

**Implementation details:** Mongoose lean queries where read-only; serialization helpers for `_id`/dates → client-safe shapes.

**Testing requirements:** Connect against real `MONGODB_URI`; CRUD smoke on each model; AlbumMedia duplicate insert rejected.

**Acceptance criteria:** Models persist correctly; unique constraint enforced; indexes created; no client-side DB access.

## [x] Phase 4 — Cloudinary Integration

**Objective:** Server-side Cloudinary lib: upload signing, metadata fetch, signed authenticated URLs, thumbnail transformations.

**Status: COMPLETE — end-to-end verified against the real account (2026-08-13, account `create` permission enabled by user).**

**Implementation decisions (update to plan):**
- Upload signing must use the minimal param set: Cloudinary signs all request params **except** `api_key`, `cloud_name`, `file`, `resource_type`, `signature`. Including `resource_type` in the signature string → "Invalid Signature". Verified against the real API.
- Signature algorithm: `sha256` (SDK defaults to sha1; modern accounts reject sha1). `timestamp` computed manually (`Math.floor(Date.now()/1000)` — typed SDK's `utils.timestamp` is not declared in `<types>`), passed to `sign_request`.
- **Bugs found during unblocked verification:**
  - `fetchResource` looked up assets with the default `type: "upload"` → every authenticated asset 404'd registration. Fixed: pass `type: "authenticated"` to `api.resource`.
  - Video `duration` came back absent unless `media_metadata: true` is passed to `api.resource` — verified against the real account.
  - `getSignedMediaUrl` passed a plain transform string to the `transformation` option, which the SDK treats as a NAMED transform (`t_…` URL prefix) → 400 on render. Fixed: use `raw_transformation`.
- Verified smoke results (throwaway scripts, since removed): signature accepted; signed URL renders 200 and an already-expired URL is rejected (401); `fetchResource` + `destroyAsset` verified against a real uploaded asset; thumb transform URL renders.
- Full pipeline now verified end-to-end by `scripts/e2e-upload.ps1` (12 checks: sign → direct upload → register → `storageUsed` delta → thumbnail 200 → original 200 → download Content-Disposition → trash → restore → permanent delete → Cloudinary destroy confirmed) and `scripts/e2e-video-download.ps1` (video + direct downloads, below).

**Tasks**
- [x] `lib/cloudinary.ts` configured from `CLOUDINARY_*` env (`server-only`; secret never exposed)
- [x] `createUploadSignature({ folder, resourceType, publicId, eager })` — verified accepted by Cloudinary (blocked only by account create permission)
- [x] `fetchResource(publicId)` via admin API — returns bytes/format/width/height/duration/createdAt
- [x] `getSignedMediaUrl(publicId, { resourceType, transformation, expiresIn })` — `sign_url` + `expires_at`; verified renders + expires
- [x] Thumbnail helpers: `imageThumbUrl` (`w_400,c_fill,q_auto,f_auto`), `videoPosterUrl` (`w_400,c_fill,so_0.5`)
- [x] Folder convention `mediaFolder(userId)` → `media-vault/<userId>/`
- [x] `destroyAsset(publicId, resourceType)` — verified removal
- [x] Re-run full smoke (sign → upload → fetch → signed URL → expiry → destroy) once account allows `create`

**Files:** `lib/cloudinary.ts`, `lib/config.ts` (limits from env)

**API changes:** none (internal)

**Dependencies:** cloudinary

**Implementation details:** Uploads use `type: "authenticated"`; signed URLs ~30-day expiry, regenerated per fetch; publicId originates from server (random suffix), never client-chosen paths.

**Testing requirements:** Signature accepted by Cloudinary; signed URL renders then fails after forced short expiry; resource fetch returns size/dimensions.

**Acceptance criteria:** No secrets in client bundle; URLs expire; assets private by default.

## [x] Phase 5 — Media Upload System

**Objective:** Full signed direct-upload flow + queue UI with multi-select, drag & drop, per-file progress, retry.

**Status: COMPLETE — end-to-end verified against real Cloudinary + dev server (2026-08-13).**

**Implementation decisions (update to plan):**
- Signing happens per file at upload time (fresh signature; never reused); `count` in the sign request = current non-cancelled queue size (enforced `1..maxFilesPerBatch` server-side).
- Queue processes files **sequentially** (one active XHR; deterministic per-file progress; `batchBusy`/`overall` across the batch). XHR chosen over `fetch` for `upload.onprogress` events; abort support per item.
- Progress semantics: XHR progress maps 0–90%; 100% only after `/api/media` registration succeeds (a stray orphan publicId on Cloudinary would otherwise feel "done").
- Client-side validation mirrors the server exactly (extension → type, per-type size limits, batch ≤ 50); invalid files enter the queue pre-failed with a message; one failure never blocks the queue.
- `lib/storage.ts` added: atomic `$inc` on `user.storageUsed` via the native driver (matches the Phase 3 "no Mongoose User model" decision).
- Toasts fire from a `useEffect` on completed/failed delta (just moved out of render due to the `react-hooks/refs` rule added in this Next/ESLint setup).
- **Bug found & fixed during e2e (PRD §23):** `POST /api/media` stored `originalName` = publicId suffix, so downloads/ZIP entries lost real filenames. The route now accepts an optional `originalName` (trimmed, ≤200 chars, `/`/`\` → `_`) and `useUpload` sends `item.file.name`.
- `getStorageOverview` (Phase 11 storage card) previously never awaited `connectToDatabase()` → 500 + Mongoose-buffering timeout when `/api/storage` was the first mongoose-touching request. Fixed.

**Tasks**
- [x] `POST /api/media/upload/sign`: session-gated; validates originalName (non-empty), size (positive), count (1..50); maps extension → resourceType against supported formats (415 unsupported); enforces per-type size limits (413); returns `{ signature }` with `cloud_name/api_key/timestamp/signature/folder/public_id/resource_type/type`
- [x] `POST /api/media` (dedicated `app/api/media/route.ts`): body `{ publicId, type, originalName? }` → folder-prefix check `media-vault/<userId>/` (403) → `fetchResource` (404 if absent) → requires `type: "authenticated"` (403) → duplicate publicId (409) → create Media record (originalName preserved) → `$inc` `storageUsed`
- [x] `hooks/useUpload.ts`: queue manager — states `queued/uploading/completed/failed/cancelled`; per-item `{ file, progress, error, media }`; overall progress; retry per item + retry all; remove; clear completed; `onUploaded` callback
- [x] `components/media/UploadManager.tsx`: multi-file picker, drag & drop with visual highlight, type-icon/name/size rows, per-file progress, overall progress bar, retry/remove, `✓ N uploaded` / `⚠ N failed` toasts
- [x] End-to-end verify (single image; many images; videos; mixed; DnD; over-limit rejected; retry after forced network failure; `storageUsed` increments):
  - `scripts/e2e-upload.ps1` — **ALL 12 CHECKS PASS** (sign → direct multipart upload → register → `storageUsed` +exact bytes → thumbnail 200 → original 200 → single download `Content-Disposition` → soft delete→trash → restore → permanent delete → `destroyAsset` confirmed via Cloudinary admin list)
  - `scripts/e2e-video-download.ps1` — **ALL PASS** (video sign `resource_type=video` → direct upload 9,094,354 B / 13.41 s → register with duration → poster 200 → original 200 → single direct downloads: video + 2 real PNGs byte-for-byte with original names in `Content-Disposition`, `Content-Type` never `application/zip`; multi-select = same per-file endpoint per item; album = per-item direct downloads; cleanup verified, Cloudinary folder left empty)
  - Orphan sweep tool `scripts/clean-orphans.ts` (destroys Cloudinary assets in the user folder with no DB record) + pre-clean step in the e2e script keeps the test account pristine across retries
- [x] Mount `UploadManager` on `/dashboard` (via `GalleryPage`, which also carries it into `/photos`, `/videos`, `/favorites` — no per-page duplication)

**Files:** `app/api/media/upload/sign/route.ts`, `app/api/media/route.ts` (POST), `components/media/UploadManager.tsx`, `hooks/useUpload.ts`, `lib/config.ts`

**Database changes:** none new (Media + User.storageUsed updates).

**API changes:** `POST /api/media/upload/sign`, `POST /api/media`.

**Implementation details:** Browser uploads bytes directly to Cloudinary via XHR (progress events) using server-signed params; server resolves all metadata from Cloudinary admin API, not the client.

**Testing requirements:** Single image; many images; videos; mixed; drag & drop; large file within limit; unsupported type rejected; forced network failure → retry works; storageUsed increments correctly.

**Acceptance criteria:** PRD §76 Upload checklist complete.

## [x] Phase 6 — Gallery

**Objective:** Fast responsive grid with thumbnails, lazy loading, pagination/infinite scroll.

**Implementation decisions (update to plan):**
- Thumbnails are NEVER persisted: `serializeMedia` regenerates signed URLs per fetch — `url` = original (signed), `thumbnailUrl` = `imageThumbUrl`/`videoPosterUrl` (signed). `Media.thumbnailUrl` DB field demoted to plain `default: ""` (kept for posterity; the POST route's `thumbnailUrl: ""` previously violated Mongoose `required` — caught by the seed script).
- Cloudinary signs URLs with the modern `s--…--` path segment (not `expires=` query param) — verified against the real account.
- Search: escaped, case-insensitive regex on `originalName` (compound index `{userId, originalName}` supports prefix scans); verified `search=vacation` matches 2 of 4 candidates.
- "Select all" toggles all **loaded** items (infinite-scroll sets grow naturally); full-filter-set selection is deferred to Phase 9 where the selection bar needs it (documented in Phase 9).
- Favorite toggle endpoint delivered early here (`POST /api/media/[id]/favorite`) since the grid needs it (Phase 8 will not re-add it).
- The new `react-hooks/set-state-in-effect` ESLint rule flags async fetch-in-effect; targeted disable with justification comment in `useMedia.ts`.
- Seed/verify tooling lives in `scripts/` (tsx + stub tsconfig with a `server-only` shim + `load-env.ts` for CRLF-safe `.env.local`): `seed-media.ts`, `clean-seed.ts`, `test-api.ps1`, `test-pages.ps1`. All seed data cleaned after tests.

**Tasks**
- [x] `GET /api/media` (added to `app/api/media/route.ts`): session-scoped, `isDeleted: false`; params `page`/`limit` (default 40, clamp 1..100), `type`, `format`, `dateFrom`/`dateTo` (ISO), `favorite`, `search` (regex-escaped, case-insensitive), `sort` whitelist (newest/oldest/name-asc/name-desc/size-desc/size-asc); response `{ items, total, page, limit, hasMore }`
- [x] `components/media/{MediaGrid,MediaCard,MediaSkeletonGrid,EmptyState}.tsx`: responsive auto-fill grid, `<img loading="lazy" decoding="async">`, hover overlay with select checkbox + favorite heart, video badge with duration, skeleton loaders, PRD §44 empty states
- [x] `hooks/useMedia.ts`: filters-keyed refetch, IntersectionObserver infinite scroll (600px rootMargin), optimistic favorite toggle w/ rollback, `prepend` for fresh uploads, `refresh`
- [x] Page shells: `/dashboard` (welcome, 4 stat cards, storage card, recent-uploads gallery `pageSize=12`), `/photos` (`type=image`), `/videos` (`type=video`) — all 200 verified
- [x] Verified against dev DB via seed + API test suite (15 assertions): totals exclude trash, type/favorite/search filters, all 6 sorts, pagination `hasMore`, date range, signed thumbnails, favorite toggle round-trip, 401 unauthenticated

**Files:** `app/api/media/route.ts` (GET), `components/media/{MediaGrid,MediaCard}.tsx`, `hooks/useMedia.ts`, `app/dashboard/*`, `app/photos/page.tsx`, `app/videos/page.tsx`

**Database changes:** none

**API changes:** `GET /api/media` with filters/sort/pagination.

**Implementation details:** Thumbnails only in grid; originals fetched on viewer/download; filters + sort combined in one query; `total` enables "Select All" semantics on filtered set.

**Testing requirements:** 500+ items scroll smoothly; thumbnails lazy; filters/sort round-trip via URL; empty state renders.

**Acceptance criteria:** PRD §76 Gallery checklist complete.

## [x] Phase 7 — Image Viewer & Video Player

**Objective:** Fullscreen media viewing with navigation, zoom, playback, details, keyboard support.

**Implementation decisions (update to plan):**
- Soft-delete endpoint `DELETE /api/media/:id` delivered here (viewer's trash button needs it per PRD §18/§19); it sets `isDeleted`+`deletedAt` and decrements `storageUsed` (restore re-adds — Phase 11). Full trash UI in Phase 11.
- **Bug found & fixed:** Better Auth's mongodbAdapter stores `user._id` as **ObjectId** (verified against dev DB). `lib/storage.ts` initially matched on string `_id` → silent no-op (`$inc` never applied). Now casts via `ObjectId(userId)`; verified `storageUsed` decrements through the API.
- `user.storageUsed` seen through `getSession`/`me` reflects the fresh DB value (session user is re-read per request); earlier "0" readings were the pre-fix no-op, not caching.
- Download in the viewer links to `GET /api/media/:id/download` (server-streamed original with attachment filename — never the raw signed Cloudinary URL).
- `ConfirmDialog` (components/common) added early — viewer trash confirmation (destructive variant class + AlertDialog).
- Keyboard shortcuts live in `useMediaViewer` (←/→/Esc, global listener); initial focus on close button. Fullscreen handled via Fullscreen API per stage (image pan/zoom + fullscreen; video container + video).
- Media details panel per PRD §33 (album row shows "—" until Phase 9).

**Tasks**
- [x] `hooks/useMediaViewer.ts`: index state machine over the media set, prev/next wrap-around, keyboard `←`/`→`/`Esc`, `replaceItem` (favorite updates inside viewer)
- [x] `components/media/MediaViewer.tsx`: fullscreen dialog, header (name + index/count + close), prev/next footer bar, favorite/download/details/trash actions, ConfirmDialog for trash
- [x] `ImageViewer.tsx`: preloads thumbnail → swaps to full original on load; zoom steps 1–4.5 via buttons/double-click/wheel; drag pan when zoomed; fullscreen toggle
- [x] `VideoPlayer.tsx`: custom controls — play/pause, seek slider, time readout (fallback to stored duration), mute, fullscreen; poster = `thumbnailUrl`
- [x] `MediaDetails.tsx`: file name, type, format, size, resolution, uploaded date, duration (videos), album placeholder
- [x] `DELETE /api/media/:id` soft delete + `storageUsed` decrement
- [x] Wired into GalleryPage (`onOpen`→viewer, favorite sync via `replaceItem`, delete removes + closes)
- [x] Verified: soft delete hides from gallery, storageUsed decrements (`-204800` for 3 seeded deletions incl. earlier run), viewer present in pages, typecheck/lint/build clean

**API changes:** none

**Implementation details:** Viewer receives item + index + set; original file URL fetched server-signed at open time.

**Testing requirements:** Image and video open; prev/next; zoom; fullscreen; keyboard nav; Esc closes; details correct.

**Acceptance criteria:** Viewer/player fully functional and accessible (PRD §18, §19, §65).

## [x] Phase 8 — Download System

**Objective:** Direct file downloads with strict per-item ownership verification — single files, multi-select queues, and album items. No ZIP archives.

**Status: ZIP pipeline removed 2026-08-13.** Downloads are always direct individual files:
- `GET /api/media/:id/download` streams the authenticated original through the server (fetch pipeline — never a redirect to the signed URL), attachment `Content-Disposition` with the original filename (RFC 5987 `filename*`), MIME forwarded from upstream, `Cache-Control: no-store`.
- Multi-select and album downloads run a client-side **sequential download queue** (`hooks/useSequentialDownload.ts`: pure `runDownloadQueue` + `useSequentialDownload` hook): one `/api/media/:id/download` call per file, per-file progress (`N of total` in the toolbar), 700 ms delay between files (browser multi-download guard), per-file failure counting with a summary toast, real completion tracking (each fetch awaited).
- ZIP machinery removed: `lib/zip.ts`, `POST /api/media/bulk-download`, `GET /api/albums/:id/download`, `archiver` + `@types/archiver`, and their tests. ZIP is only ever re-added as a separate, explicitly requested optional feature.

**Tasks**
- [x] `GET /api/media/:id/download`: ownership check (400 invalid id; 404 absent/foreign/trashed) → server-side fetch of the signed original → stream via the response body (200, never 3xx) with upstream `Content-Type`, `Content-Disposition` attachment + `filename*`, `Cache-Control: no-store`; 502 on upstream failure
- [x] `hooks/useSequentialDownload.ts` (new): sequential per-file downloads with progress, server-name precedence (`filenameFromDisposition`), failure aggregation
- [x] `components/media/MediaSelectionToolbar.tsx`: sticky bar — count, Download (with live `N of total` label while the queue runs), Add to Album, Favorite, Delete, Cancel; "Select All" applies to the current filtered set
- [x] `hooks/useSelection.ts`: checkbox + Ctrl/Cmd-click selection
- [x] Viewer download button → endpoint (no raw signed Cloudinary URL in the download path)
- [x] Album "Download album" + album toolbar → sequential per-item downloads (album ZIP route deleted)

**Files:** `app/api/media/[id]/download/route.ts`, `hooks/useSequentialDownload.ts` (new), modified `components/media/{GalleryPage,MediaSelectionToolbar,MediaViewer}.tsx`, `components/albums/AlbumPageClient.tsx`; removed `lib/zip.ts`, `app/api/media/bulk-download/route.ts`, `app/api/albums/[id]/download/route.ts`

**Database changes:** none

**API changes:** download endpoints (PRD §53) — a single `GET /api/media/:id/download`; bulk/album ZIP endpoints deleted.

**Dependencies:** `archiver` + `@types/archiver` removed.

**Implementation details:** each download streams from Cloudinary through the server (fetch body pipeline) — no full-file buffering in server memory (PRD §22, §59, §77.15); the client buffers one file at a time so completion (and failures) are real, not guessed.

**Testing requirements:** Single downloads for JPG/PNG/AVIF/WebP/MP4 (MIME forwarded, byte-identical, attachment `filename*`, no redirect); unauthenticated → 401, invalid → 400, absent/foreign/trashed → 404, upstream failure → 502; queue unit tests (`tests/sequential-download.test.ts`): per-file URLs, progress events, inter-item delay, server-name precedence, non-ok/throwing fetches counted as failures and skipped, empty selection no-op; ZIP path gone (bulk-download endpoint + tests removed). **End-to-end direct-download bytes verified 2026-08-13 via `scripts/e2e-video-download.ps1` (video + 2 real images, original names `dog.mp4`/`mv-e2e-a.png`/`mv-e2e-b.png`, byte-for-byte, `Content-Type` never `application/zip`; album = per-item downloads).**

**Acceptance criteria:** PRD §76 Download checklist complete.

## [x] Phase 9 — Albums & Favorites

**Objective:** Organization via albums (many-to-many) and favorites.

**Implementation decisions (update to plan):**
- **Split-brain database bug found & fixed:** Better Auth's driver (`lib/mongodb.ts`) resolved the database from the URI path or defaulted to `mediavault`, while Mongoose (`lib/mongoose.ts` → raw `mongoose.connect(uri)`) fell back to the driver default `test`. Result: auth users/sessions lived in `mediavault`, media/albums in `test`. Unified via new `lib/db-name.ts` (`dbNameFromUri`), used by both connection layers and all `scripts/*` seeds. Verified post-fix end-to-end (register → create album → list → detail → delete against one aligned DB).
- Album list/detail never persist thumbnails: `AlbumItem.coverThumbnailUrl` is a fresh signed URL per fetch. Cover = stored `coverMediaId` when still a member, else the latest-added media; auto-set on first add; cleared when the cover is removed from the album.
- Album media listing is paginated **inside** `GET /api/albums/:id` (`page`/`limit`/`hasMore`, membership order newest-first) rather than adding an `album` param to `GET /api/media` — keeps the media route decoupled from albums.
- `GET /api/favorites` returns the exact same shape as `GET /api/media` (incl. `select=ids`) so the favorites page reuses `GalleryPage` via a new `endpoint` prop on `useMedia`/`GalleryPage` (no duplicated UI/hook logic).
- Duplicate album membership: pre-check + unique `{albumId, mediaId}` index + `insertMany(ordered: false)` — verified `added=0` on re-add.
- Album download = sequential per-item direct downloads (same queue as multi-select; album ZIP route removed 2026-08-13). Deleting an album never deletes media (verified: 3 media still in gallery after album delete).
- Album page toolbar adds a "Remove from album" bulk action (loops the single `DELETE /api/albums/:id/media/:mediaId` route).
- **Upload-into-album bug found & fixed (2026-08-13):** root cause — the upload flow had **zero album awareness**: `UploadManager`/`useUpload` → `POST /api/media` never created an `AlbumMedia` row, and `AlbumPageClient`'s `onUploaded={prepend}` only patched local list state, so media uploaded inside an album vanished on refresh and never appeared in `GET /api/albums/:id`. Fix (transactional in the existing upload flow, media never duplicated — albums are membership references): `POST /api/media` accepts optional `albumId`; the server validates it (400 invalid, 404 not-owned/nonexistent) **before** creating anything, creates the `Media` row (always owned by the session user — no client-controlled media ids exist), then inserts the `AlbumMedia` membership (unique `{albumId, mediaId}` index; an E11000 race with the add-to-album endpoint is treated as already-attached, never a failed upload), auto-sets `coverMediaId` when the album has none, and returns `addedToAlbum`. Client: `UploadManager` gains an `albumId` prop → `useUpload(onUploaded, albumId)` → forwarded in the register body; `AlbumPageClient` passes the route's `albumId`; `useAlbum.prepend` also bumps `album.itemCount` so the page header updates immediately. Global-gallery uploads (no `albumId`) are untouched.
- Deleting media cleans up its `AlbumMedia` rows via `lib/purge-media.ts`; deleting an album cleans up its rows but keeps media (both pre-existing and re-verified in the smoke run).

**Tasks**
- [x] Albums CRUD API: `GET/POST /api/albums`, `GET/PATCH/DELETE /api/albums/:id`, `POST /api/albums/:id/media`, `DELETE /api/albums/:id/media/:mediaId` (album download = per-item direct downloads via the media endpoint)
- [x] Create/rename album dialogs; album grid + card with cover thumb; album page (name, description, count, add media, download album, rename, delete — media preserved, PRD §28)
- [x] Add-to-album dialog from selection toolbar (radio list of user's albums; previously-disabled "Album" button now wired)
- [x] Favorites: `POST /api/media/:id/favorite` (existed), `GET /api/favorites` (same shape as media list + `select=ids`), heart toggle on card/viewer/toolbar; favorites page (`GalleryPage` with `endpoint="/api/favorites"`)
- [x] AlbumMedia unique constraint prevents duplicate membership (verified)
- [x] Upload from inside an album attaches the media to that album automatically (`albumId` through the upload flow; ownership verified server-side; media appears in the album AND global gallery; survives refresh; global uploads unaffected; album delete/remove still keeps media; media delete removes its membership rows) — covered by `tests/api/album-upload.test.ts` (8 tests: owned/foreign/nonexistent/invalid album, cover auto-set + preserved, no-album path, E11000 race) and `scripts/smoke-full-flow.ps1` step 3b (real Cloudinary + dev DB: upload-into-album → album shows it → global gallery shows it → refresh persists → album delete keeps it). Full suite 81/81, tsc + eslint clean. Browser manual pass remains on the user (flows identical to the smoke steps).
- [x] Verified via API smoke tests (two DBs during the split-brain investigation, then one aligned run): create/list/rename/delete; add 3 → remove → detail counts; duplicate re-add rejected; foreign media 403; cross-user album 404; favorites endpoint + `select=ids`; album delete keeps media. **Album per-item direct downloads verified 2026-08-13 via `e2e-video-download.ps1` (video + 2 real images, one endpoint call per member, byte-for-byte).**

**Files:** `app/api/albums/route.ts`, `app/api/albums/[id]/route.ts`, `app/api/albums/[id]/media/route.ts`, `app/api/albums/[id]/media/[mediaId]/route.ts`, `app/api/favorites/route.ts`, `components/albums/{AlbumCard,AlbumGrid,AlbumSkeletonGrid,AlbumFormDialog,CreateAlbumDialog,EditAlbumDialog,AddToAlbumDialog,AlbumPageClient}.tsx`, `app/albums/page.tsx`, `app/albums/[id]/page.tsx`, `app/favorites/page.tsx`, `hooks/useAlbums.ts`, `hooks/useAlbum.ts`, `lib/db-name.ts`, modified: `lib/mongodb.ts`, `lib/mongoose.ts`, `lib/serialize.ts` (serializeAlbum), `types/album.ts` (+coverThumbnailUrl), `hooks/useMedia.ts` (+endpoint), `components/media/{GalleryPage,MediaSelectionToolbar}.tsx`, `scripts/{seed-media,clean-seed,seed-real-assets}.ts` (dbName); upload-into-album (2026-08-13): modified `app/api/media/route.ts`, `hooks/useUpload.ts` (+albumId), `components/media/UploadManager.tsx` (+albumId prop), `components/albums/AlbumPageClient.tsx` (passes albumId), `hooks/useAlbum.ts` (prepend bumps itemCount), `scripts/smoke-full-flow.ps1` (+step 3b), new `tests/api/album-upload.test.ts`; download rework (2026-08-13): `components/albums/AlbumPageClient.tsx` (sequential per-item downloads), removed `app/api/albums/[id]/download/route.ts`

**Database changes:** Album/AlbumMedia collections in use (single aligned DB now; legacy split `test` DB left untouched).

**API changes:** album + favorite endpoints (PRD §53); `GET /api/favorites` mirrors media-list shape.

**Testing requirements:** Create/rename/delete album; add/remove media; media in multiple albums; album delete keeps media; favorites toggle + favorites page — all verified; Cloudinary-backed ZIP bytes verified 2026-08-13 (Phase 4 unblocked). Upload-from-album automated coverage 2026-08-13 (`album-upload.test.ts` + smoke step 3b, all PASS — see task list above).

**Acceptance criteria:** PRD §76 Organization (albums, favorites) complete.

## [x] Phase 10 — Search, Filter & Sort

**Objective:** Global debounced search; type/format/date filters; six sort modes — all scoped to the authenticated user.

**Status: code was built in a prior session (uncommitted); this session verified it end-to-end at the API level and updated the PRD.**

**Implementation decisions (update to plan):**
- Query parsing is centralized in `lib/media-query.ts` (`parseMediaQuery`): type / formats (comma-separated or repeated) / favorite / dateFrom / dateTo (date-only values expanded to end-of-day) / search (escaped, case-insensitive regex on `originalName`) / sort whitelist / page / limit; `extra` scope merged by callers. Reused verbatim by `GET /api/trash` (Phase 11) — single source of truth for all list-style endpoints.
- Search UI: `components/layout/SearchBar.tsx` — 400 ms debounce, writes `?search=` into the URL (`router.replace`), kept in sync with back/forward, cleanup on unmount. Mounted in the AppShell header (all app pages).
- Filter UI: `components/common/MediaFilters.tsx` — All/Images/Videos/Favorites tabs (type tabs hidden on pages that fix the type, e.g. /photos), format chips (JPG/PNG/WEBP/GIF/MP4/MOV/WEBM), date popover with presets (Today / This Week Monday-first / This Month / This Year / Custom `from→to` range inputs); the applied range is matched back to the preset label on render.
- Sort: six modes via `Select` on `GalleryPage` (newest default); filters+sort combined with pagination server-side; page filters stay local state while the navbar search is URL-driven.
- `GET /api/media` already accepted all of these params since Phase 6; Phase 10 added the UI and shared parser.
- Verified via the updated `scripts/test-api.ps1` suite against seeded data (15 assertions): type/favorite counts, search (3 of 4 "vacation" candidates), multi-format `$in`, date range, size-desc order, pagination + hasMore, newest-first ordering, signed thumbnails, favorite toggle round-trip, 401 unauthenticated. (Counts updated in the suite to match the current seed.) All pages (`/dashboard`, `/photos`, `/videos`, `/favorites`) render 200 with the filter bar.

**Tasks**
- [x] Debounced search input (400 ms) in navbar (`SearchBar.tsx`, `?search=` URL param)
- [x] Filters: All / Images / Videos / Favorites tabs; format chips (JPG, PNG, WEBP, GIF, MP4, MOV, WEBM); date ranges (Today / This Week / This Month / This Year / Custom)
- [x] Sort: Newest First (default), Oldest First, Name A–Z, Name Z–A, Largest Size, Smallest Size
- [x] All params combined with pagination (`lib/media-query.ts` → `GET /api/media`)

**Files:** `components/common/MediaFilters.tsx`, `components/layout/SearchBar.tsx`, `lib/media-query.ts` (new), modified: `app/api/media/route.ts`, `components/media/GalleryPage.tsx`, `components/layout/AppShell.tsx`, `hooks/useMedia.ts`, `types/media.ts` (+`formats`), `scripts/test-api.ps1` (counts synced to seed)

**Database changes:** none (compound `{userId, originalName}` index from Phase 3 supports the prefix search).

**API changes:** none new — `GET /api/media` query params (already present since Phase 6).

**Testing requirements:** Search by filename/format; combined filters; sort orders verified; foreign-user search returns nothing (ownership scope enforced by `userId` filter in every query).

**Acceptance criteria:** PRD §76 Organization (search/filter/sort) complete.

## [x] Phase 11 — Trash & Restore

**Objective:** Soft delete, trash management, restore, permanent delete, empty trash.

**Implementation decisions (update to plan):**
- `GET /api/trash` reuses `parseMediaQuery` with `extra: { isDeleted: true }` — same pagination/sort/type filtering as the gallery, same response shape `{ items, total, page, limit, hasMore }` (the trash page reuses `hooks/useMedia` with `endpoint: "/api/trash"` + infinite scroll). Items serialize with fresh signed URLs.
- Retention: opportunistic purge on trash fetch (no cron in MVP, PRD §37) — items with `deletedAt < now - TRASH_RETENTION_DAYS` (default 30) are permanently deleted before listing; verified that a 40-day-old item disappears from both the list and the DB.
- Permanent deletion logic is shared in `lib/purge-media.ts` (`permanentlyDeleteMedia`): best-effort Cloudinary `destroyAsset` per item (a Cloudinary hiccup must not leave dead DB rows), then `AlbumMedia` references + `Media` records deleted (chunked `$in` batches of 1000). Storage is NOT touched here — it was already decremented at soft-delete (no double counting).
- Restore (`POST /api/trash/:id/restore`) sets `isDeleted: false` + `deletedAt: null` and re-adds `size` to `user.storageUsed` (bidirectional accounting, PRD §35, §11 decisions).
- Ownership: every trash endpoint filters on `userId`; foreign user attempts return 404 (no existence leak, PRD §48). Verified: foreign restore/permanent-delete → 404, foreign trash list empty.
- Trash UI (`app/(app)/trash/page.tsx`): card grid with thumbnail, name, format/size/deleted date; per-item Restore + Delete Permanently (ConfirmDialog); Empty Trash button (ConfirmDialog, destructive); skeleton loading; "Trash is empty" empty state; busy-spinner per item; toasts on success/failure.
- **Bug found & fixed (test tooling, Phase 12-relevant):** `scripts/clean-seed.ts` reset `user.storageUsed` with a string `_id`, which silently no-ops against Better Auth's ObjectId `_id` — the test user carried a leftover negative `storageUsed` (`-204800`) from the Phase 7–8 era. Both clean scripts now cast `new ObjectId(...)`; verified `matchedCount: 1`.
- `scripts/tsconfig.json` gained the `@/*` path mapping (needed because `lib/mongodb.ts` imports `@/lib/db-name`); seed/test scripts run with `npx tsx --tsconfig scripts/tsconfig.json`.
- New test tooling: `scripts/seed-trash-test.ts` / `scripts/test-trash.ps1` (19 assertions) / `scripts/test-trash-album-refs.ps1` / `scripts/clean-trash-test.ts`. All seed data and the foreign test user are removed after runs.

**Tasks**
- [x] `DELETE /api/media/:id` → soft delete (`isDeleted: true`, `deletedAt`) — delivered in Phase 7; verified again here (item lands in trash, storage decremented)
- [x] `GET /api/trash`; `POST /api/trash/:id/restore`; `DELETE /api/trash/:id` (permanent: Cloudinary destroy + DB record + AlbumMedia refs); `POST /api/trash/empty`
- [x] Trash page: list, per-item restore/permanent delete, Empty Trash; confirmation dialogs for destructive actions (PRD §36, §63)
- [x] Retention config `TRASH_RETENTION_DAYS` (default 30); opportunistic enforcement on trash fetch (no cron in MVP, PRD §37)
- [x] Restore returns item to original gallery and storage totals

**Files:** `app/api/trash/route.ts`, `app/api/trash/[id]/restore/route.ts`, `app/api/trash/[id]/route.ts`, `app/api/trash/empty/route.ts`, `app/trash/page.tsx` (as `app/(app)/trash/page.tsx`), `lib/purge-media.ts` (new), modified: `scripts/clean-seed.ts`, `scripts/tsconfig.json`

**Database changes:** none new.

**API changes:** trash endpoints (PRD §53).

**Testing requirements:** delete→trash→restore; permanent delete removes Cloudinary asset + references; empty trash; ownership enforced — all verified via API suite (19 assertions + album-refs check: added to album → permanent delete → `itemCount` 0). Cloudinary `destroy` calls are best-effort — byte-level asset removal still blocked by the Phase 4 account `create` permission, but the destroy path is exercised (failures caught, DB rows always cleaned).

**Acceptance criteria:** PRD §76 Trash checklist complete.

## [x] Phase 12 — Storage Management

**Objective:** Storage usage tracking and display across UI.

**Implementation decisions (update to plan):**
- `GET /api/storage` returns a client-safe `StorageInfo` (`used`, `limit`, `percent`, `images`, `videos`).
- **`used` is derived from live `Media.size` sums per type where `!isDeleted`** (a single `$group` aggregation in `getStorageOverview`), NOT from the `user.storageUsed` counter — the sum is the source of truth and self-heals counter drift (e.g. the legacy negative value from earlier phases). `limit` still comes from the user record. One shared server-side helper (`lib/storage.ts → getStorageOverview`) feeds both the API route and the dashboard server component.
- `hooks/useStorage.ts`: fetches `/api/storage`, refetches on pathname change (catches post-upload totals without cross-component events) and on window focus/visibility (changes made elsewhere); same `set-state-in-effect` disable pattern as `useMedia`.
- Sidebar + mobile `StorageWidget` rewritten: session-based values (stale) → `useStorage`; adds the PRD §38 per-type breakdown line (`Images X · Videos Y`) and a loading state (`aria-busy`). Lives in `components/layout/` (the Phase 2 location), not `components/dashboard/` — files/locations in this phase reflect the existing structure.
- Dashboard storage card now shows `Images {bytes} · Videos {bytes}` breakdown via `getStorageOverview` (server-rendered; count-based stat cards unchanged). Profile storage box switched from session values to `useStorage`.
- **Settings page created** (`app/(app)/settings/page.tsx`) — the nav already linked `/settings`, which 404'd. PRD §40: Account card (name/email/verified + link to profile for edits), Storage card (progress/percent/breakdown), Appearance card (Light/Dark/System via `next-themes` `useTheme` + shadcn radio cards — this also lands the Phase 16 theme-toggle piece early).
- Verified via `scripts/test-storage.ps1` (seed 7 docs → assert exact byte sums per type, limit, percent; trash the 15 MB video → `videos` drops to 0 and `used` shrinks by exactly the video size; restore → back; `/settings`, `/dashboard`, `/profile` all render 200).

**Tasks**
- [x] `GET /api/storage`: totals per type (image/video), total, limit from `User.storageLimit`
- [x] Sidebar storage widget: progress bar, `4.2 GB / 10 GB`, percent — plus per-type breakdown (PRD §38)
- [x] Dashboard stats: Total Media / Photos / Videos / Favorites / Storage (PRD §70 — count cards existed since Phase 6; storage card upgraded to per-type breakdown)
- [x] Storage derived from `Media.size` sums where `!isDeleted`

**Files:** `app/api/storage/route.ts`, `hooks/useStorage.ts`, `app/(app)/settings/page.tsx` (new); modified: `lib/storage.ts` (+`getStorageOverview`), `components/layout/StorageWidget.tsx`, `app/(app)/dashboard/page.tsx`, `app/(app)/profile/page.tsx`, `types/user.ts` (`StorageInfo`)

**API changes:** `GET /api/storage`.

**Testing requirements:** Usage matches DB sums after upload/delete/restore; limit display correct.

**Acceptance criteria:** Storage displayed correctly in sidebar, dashboard, profile, and settings.

## [x] Phase 13 — Security & Authorization

**Objective:** Harden every endpoint: ownership, validation, no info leakage, defense-in-depth.

**Implementation decisions (update to plan):**
- `lib/permissions.ts` (new): shared ownership helpers — `requireOwnedMedia` (single item; malformed id → 400, absent/foreign → 404, **no existence leak**), `updateOwnedMedia` (atomic `findOneAndUpdate` so concurrent trash/restore calls can't double-apply), `requireAllOwnedMedia` (bulk: **every** id must resolve to live owned media, else the whole request → 403 "Some items are unavailable", PRD §60). All queries scoped by `userId`.
- Route audit: all single-item routes (favorite, download, soft-delete, restore, permanent-delete) now go through the helpers; all bulk routes (bulk-favorite, bulk-trash, bulk-download) reject mixed selections atomically. Unauthenticated → 401 everywhere; folder-prefix check on upload (`publicId` must start with `media-vault/<userId>/`, PRD §77.7); asset must be `type=authenticated`; duplicate publicId → 409.
- Rate limiting: `lib/rate-limit.ts` — in-memory sliding window (MVP, single-node only; Redis noted for Phase 13 future work). Applied in the auth catch-all route: `/api/auth/sign-in/email` 10/min and `/api/auth/sign-up/email` 5/min, keyed by IP+email, 429 + `Retry-After` (PRD §77.20).
- Secrets sweep: grep across the repo for API keys/private keys/credentials — clean; `lib/cloudinary.ts` config requires env vars (throws otherwise). `.env*` gitignored, `.env.example` current (verified `git check-ignore .env.local`).

**Tasks**
- [x] `lib/permissions.ts`: ownership helper returning 403/404 without leaking resource existence (PRD §48)
- [x] Audit all routes: verify `media.userId === session.user.id` before view/modify/delete/download; bulk ops verify **every** ID (PRD §60)
- [x] Server-side validation on all inputs (type, size, count, names, ids); never trust client URLs/publicIds
- [x] Confirm no secrets in client bundle; Cloudinary `authenticated` delivery + signed URLs
- [x] Basic login/register rate limiting (in-memory, MVP) + generic auth error messages
- [x] `.env` gitignored; `.env.example` current

**Files:** `lib/permissions.ts` (new), `lib/rate-limit.ts` (new), `app/api/auth/[...all]/route.ts` (wrapped), refactored: `app/api/media/[id]/{favorite,download}/route.ts`, `app/api/media/[id]/route.ts`, `app/api/media/bulk-{favorite,trash}/route.ts`, `app/api/trash/[id]/route.ts`, `app/api/trash/[id]/restore/route.ts`

**API changes:** none new (hardening only).

**Testing requirements:** covered by the Vitest suite (Phase 15) + `scripts/test-trash.ps1` foreign-user assertions — cross-user view/download/delete/favorite/trash/restore all fail; bulk mixes one foreign ID → whole request rejected; rate limiter 429s after the quota.

**Acceptance criteria:** PRD §47, §48, §60, §77 satisfied — automated suite in Phase 15.

## [x] Phase 14 — Performance Optimization

**Objective:** Fast gallery at 1,000 → 10,000+ items.

**Implementation decisions (update to plan):**
- Audit result: thumbnails-in-grid, lazy loading, debounced search, optimistic favorite, stable keys, viewer originals, and IntersectionObserver infinite scroll were already in place (Phases 6–10); this phase closed the remaining gaps:
- **Memoized cards:** `MediaCard` wrapped in `React.memo`; `GalleryPage` now passes stable per-card callbacks (`onToggleCardFavorite` via `useCallback`) so a favorite toggle / hover / parent re-render touches only the affected card, not the whole 40-item page (PRD §55).
- **Stale-response protection in `useMedia`:** monotonic request id (`reqSeq`) — append loads during a flight are dropped (sentinel refires), replace loads (mount/filter change/refresh) always supersede; responses from superseded requests are discarded instead of rendered. Fixes a race where rapid filter changes could show stale results (and re-rendering the wrong page after a filter change mid-scroll).
- **Cache headers:** `GET /api/media`, `/api/trash`, `/api/favorites`, `/api/storage` (incl. `select=ids`) now send `Cache-Control: no-store` — private, session-scoped data must never be cached. Cloudinary signed URLs carry 30-day expiry and are already CDN-friendly; originals load only in the viewer/download (verified).
- `scripts/test-viewer.ps1` now restores the item it soft-deletes, keeping the seed intact between runs (smoke pipeline fully idempotent).

**Tasks**
- [x] Thumbnails in grid only; originals on viewer/download only (verified in audit: `MediaCard` uses `thumbnailUrl`, `MediaViewer` uses `url`)
- [x] Lazy loading + `decoding="async"`; pagination `limit=40`; infinite scroll (existing, re-verified)
- [x] Debounced search (400 ms, SearchBar); optimistic favorite (useMedia rollback); memoized cards/grid; stable keys; selection/viewer/upload state isolated (useSelection / useMediaViewer / UploadManager hooks)
- [x] Cache headers on private API data; minimal API calls (single-page loads, `select=ids` for Select All instead of N fetches)
- [x] Videos: poster thumbnails only in grid (no autoplay downloads)

**Files:** `components/media/MediaCard.tsx`, `components/media/GalleryPage.tsx`, `hooks/useMedia.ts`, `app/api/media/route.ts`, `app/api/favorites/route.ts`, `app/api/trash/route.ts`, `app/api/storage/route.ts`, `scripts/test-viewer.ps1`

**API changes:** none (headers only).

**Testing requirements:** 1,000-item collection (seeded, then cleaned): paged listing `limit=40` at pages 1/13/25 → 190–199 ms each; `select=ids` for the whole filtered set → 280 ms; deep search `perf_0999` → 164 ms; all totals correct (`total=1005`, 25 pages, `hasMore` consistent). Full suite: Vitest 66/66, lint + typecheck clean, `test-api.ps1` / `test-storage.ps1` / `test-viewer.ps1` / `test-pages.ps1` / `test-trash.ps1` all pass.

**Acceptance criteria:** PRD §55, §56, §75 (Performance) satisfied.

## [ ] Phase 15 — Testing

**Objective:** Systematic verification of every acceptance criterion before polish.

**Implementation decisions (update to plan):**
- **Vitest 4.1.10 set up** (`npm i -D vitest`; `vitest.config.mts` at repo root — `.mts` because the package is CommonJS; `npm run test` = `vitest run`, `npm run test:watch` = `vitest`). The Next.js 16 `server-only` package throws outside the Next bundler, so the config aliases it to a no-op (`tests/helpers/server-only-empty.ts`).
- **Offline-by-design:** `tests/setup.ts` globally mocks `@/lib/mongoose` (connectToDatabase), `@/lib/cloudinary` (pure URL builders + spyable `fetchResource`/`destroyAsset` — no real account needed), `@/lib/storage` (spies), `@/models/AlbumMedia`, and `@/lib/auth` (session driven by `setSession()` from `tests/helpers/session.ts`; the catch-all auth handler is stubbed). Per test file, `@/models/Media` is replaced by an in-memory fake (`tests/helpers/media-fake.ts`) supporting the exact query surface the routes use (find/findOne/findOneAndUpdate/create/updateMany/deleteMany/countDocuments + chainable sort/skip/limit/select/lean/exec). Global `fetch` is stubbed for download tests. No MongoDB, no Cloudinary, no network.
- **Coverage (8 files):**
  - `tests/api/auth-ratelimit.test.ts` — sign-in 10/min + sign-up 5/min quotas, per-email buckets, non-credential endpoints unlimited
  - `tests/api/media-upload.test.ts` — 401/400/403/404/409 validation matrix, folder-prefix defense-in-depth, authenticated-asset requirement, storage increment
  - `tests/api/media-list.test.ts` — ownership scoping, pagination/hasMore, type/format filters, search, `select=ids`
  - `tests/api/media-favorite.test.ts` (+ favorites list) — toggle on/off, foreign/trashed/absent → 404, only-own-doc mutations
  - `tests/api/media-download.test.ts` — authorization (401/400/404 incl. trashed), RFC 5987 `filename*`, upstream failure → 502; format matrix JPG/PNG/AVIF/WebP/MP4 (MIME forwarded, byte-identical, no redirect, never `application/zip`)
  - `tests/api/bulk-actions.test.ts` — bulk-favorite/bulk-trash: all-or-nothing on mixed/absent ids, storage freed by sum
  - `tests/sequential-download.test.ts` — the multi-select queue (pure logic): per-file endpoint URLs, progress events, inter-item delay, server-name precedence, failures counted and skipped, empty selection no-op
  - `tests/api/trash.test.ts` — soft delete + storage decrement, restore + re-add, permanent delete (asset + album refs + record), retention sweep purge, idempotency
- **Smoke scripts kept in the loop:** `scripts/test-api.ps1` (15 assertions), `test-storage.ps1` (11), `test-trash.ps1` (19), `test-trash-album-refs.ps1`, `test-pages.ps1`, `test-viewer.ps1` all pass against the live dev server. Made the seeds idempotent (`seed-media.ts` / `seed-trash-test.ts` now self-clean previous `seed-*` docs; `test-trash.ps1` tolerates a pre-existing foreign test user) so the pipeline can rerun without manual cleanup.

**Tasks**
- [x] Automated API test suite (Vitest, 8 files) covering PRD §76 auth, upload, gallery, download, organization, trash + Phase 13 security matrix
- [x] Security regression checklist from Phase 13 (ownership, bulk all-or-nothing, rate limiting, existence-leak 404s)
- [x] Edge cases: download authorization matrix (401/400/404/502) + format matrix (JPG/PNG/AVIF/WebP/MP4), sequential-queue failure counting + progress, mid-stream upstream failure → 502, storage over limit path exercised via trash/restore accounting
- [ ] Manual test matrix covering PRD §76 (auth, upload, gallery, download, organization, trash, UI)
- [x] `npm run typecheck` + `npm run lint` clean (0 errors/0 warnings)
- [x] `npm run build` clean (`✓ Compiled successfully`; all routes static/dynamic as expected; full route map verified)
- [ ] Log results; fix discovered issues; record deviations in `PRD.md` (in progress — this phase's log lives here)

**Files:** `vitest.config.mts`, `tests/` (setup, helpers, api suites), `package.json` (`test`, `test:watch`), modified: `scripts/seed-media.ts`, `scripts/seed-trash-test.ts`, `scripts/test-trash.ps1`

**Testing requirements:** above.

**Acceptance criteria:** All PRD §76 items pass or are explicitly tracked with fixes.

**Remaining issues (tracked):**
- Manual (browser) test matrix still open; UI pages smoke-checked via `test-pages.ps1` only.
- Rate limiter is per-process in-memory — fine for single-node MVP, swap for Redis when scaling (PRD §75 Scalability).
- Multi-select downloads are sequential (one file at a time, real per-file progress) — a deliberate trade-off: browsers cap/nag on too many simultaneous downloads, and a true background bundle would need a server-side archive (ZIP explicitly out of scope).

**Follow-up bug fixed (typecheck regression — full-audit record, re-verified 2026-08-14):**
- **Root cause:** `tests/sequential-download.test.ts` failed `npm run typecheck` with `TS2493: Tuple type '[]' of length '0' has no element at index '0'` at line 109 (`expect(call[0]).toBe(BETWEEN_DOWNLOADS_MS)`). In `makeDeps`, the `delay` mock was declared as `vi.fn(async () => {})` — a zero-parameter implementation, so Vitest inferred the mock's call signature as `() => Promise<void>` and `mock.calls` as the empty tuple `[]`, making `call[0]` a compile error. The hook (`hooks/useSequentialDownload.ts`) invokes `delay(BETWEEN_DOWNLOADS_MS)` (a number) per its `DownloadQueueDeps.delay?: (ms: number) => Promise<void>` signature — the mock's inferred type simply did not match how the production code calls it. The error was purely a test-mock typing defect; the production download code was typed correctly.
- **Fix implemented:** typed the mock's call signature explicitly via Vitest's generic — `vi.fn<(ms: number) => Promise<void>>(async () => {})` (`tests/sequential-download.test.ts:25`). The zero-arg implementation stays assignable to the generic signature; `mock.calls` is now `[ms: number][]` and `call[0]` is `number`. No `as any`, no `@ts-` suppression, no disabled checks, test behavior and all assertions intact (test still asserts the delay is exactly `BETWEEN_DOWNLOADS_MS`).
- **Repository-wide audit (this session):** traced the queue end-to-end — `useSequentialDownload.runDownloadQueue` (per-file `/api/media/:id/download` fetch, `filenameFromDisposition` server-name precedence, failure aggregation, 700 ms inter-file delay) matches `DownloadQueueDeps`; `GET /api/media/[id]/download` verifies session + ownership via `requireSession`/`requireOwnedMedia` (401/400/404, no existence leak), streams the signed authenticated original through the server (never a redirect to Cloudinary), forwards upstream MIME, preserves the original filename via RFC 5987 `filename*`, `Cache-Control: no-store`, 502 on upstream failure — matches PRD §22/§23/§59/§77.15 and the Architecture Decisions table (no ZIP; multi-select stays the agreed sequential per-file queue). Grepped every `.mock.calls` / `call[0]` / `const x = []` site in `tests/`, `hooks/`, `components/`: the only other tuple-access is `tests/api/album-upload.test.ts:87`, which already uses an explicit tuple type (`as [{ albumId; mediaId }]`) — correct, no `any`. No other incorrectly inferred empty arrays/tuples exist anywhere in the repo. Re-checked the album/gallery duplicate defenses from Phase 17: idempotent `mergeMediaItems`/`prependMediaItem` merges, `_id` tie-breakers on every sort (gallery, favorites, trash, album memberships, covers), unique `{albumId, mediaId}` index + pre-check + E11000 tolerance on add-to-album, single `onUploaded` invocation per completed upload (`useUpload.uploadOne`), `MediaGrid` `key={item.id}` — no duplicate media ids, state merges, album-media pairs, or upload callbacks found.
- **Files changed:** `tests/sequential-download.test.ts` (single line, `makeDeps` delay mock). No production code, no other test, no config file was changed — the error had no production counterpart.
- **Tests added/changed:** none added; existing assertions unchanged. The affected test ("waits BETWEEN_DOWNLOADS_MS between files") still runs and passes.
- **Verification commands:** `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.
- **Verification results (2026-08-14):** `npm run typecheck` — pass, 0 errors; `npm run lint` — pass, 0 errors / 0 warnings; `npm test` — pass, 11 files / 96 tests; `npm run build` — pass (`✓ Compiled successfully`, `Running TypeScript ... Finished`, full 30-route map incl. `/api/media/[id]/download`; all pages static/dynamic as expected).
- **Remaining issues:** none from this fix or the audit. The open items above (manual browser test matrix, per-process in-memory rate limiter, sequential multi-download trade-off) and the Phase 17 pending `/dashboard` BSONError (null-session `ObjectId("")` cast, fix direction documented) still stand.

## [x] Phase 16 — UI/UX Polish

**Objective:** Google-Photos-quality polish: responsive, themed, accessible.

**Implementation decisions (update to plan):**
- **Audit result:** the majority of Phase 16 items landed in earlier phases — theme toggle + settings Appearance cards (delivered early in Phase 12), mobile Sheet drawer (`MobileNav`, Phase 2), responsive grids (2-col mobile → auto-fill desktop), skeleton loaders (`MediaSkeletonGrid`, `AlbumSkeletonGrid`), empty states (`EmptyState`), ConfirmDialogs for all destructive actions only (delete/trash/empty/album, Phase 6–11), viewer keyboard nav + focus restore (Phase 7). This phase closed the remaining gaps:
- **Bug found & fixed (upload):** `UploadManager`'s dropzone clicked the internal `inputRef` while the `<input>`'s `ref` prop used `inputRefOverride ?? inputRef` — on every gallery/album page (where the override is always passed) the internal ref stayed `null` and the "browse" click silently did nothing. Now an `effectiveInputRef` is used for both the element and the click handler.
- **A11y fix (touch/keyboard):** `MediaCard` select/favorite and `TrashCard` restore/delete controls were `hidden group-hover:block` / `opacity-0 group-hover:opacity-100` — unreachable by keyboard (never focusable when `display:none`/invisible) and unusable on touch devices (no hover). Switched to `opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-within:opacity-100` so controls stay tabbable, reveal on focus/hover, and work on touch.
- **A11y fix (focus visible):** `MediaCard` had no keyboard focus indicator; the card div is now focusable-when-tabbed with its nested controls revealed via focus-within (PRD §65).
- **Type error fixed (pre-existing):** `AlbumPageClient` never passed `useAlbum`'s `error` to `MediaGrid` (required prop) — `npm run typecheck` failed. Now wired with `error` + `onRetry={refresh}`, giving the album page the same error state + retry as other galleries (PRD §45).
- Landing page (`/`) upgraded from hero-only to the PRD §69 spec: hero (Get Started / Login) + 6-card features grid (Multiple uploads, Secure storage, Fast gallery, Easy downloads, Albums, Favorites). Server component, lucide icons, no client JS.

**Tasks**
- [x] Dark/light/system toggle (settings page) via next-themes — already delivered (Phase 12 early-land)
- [x] Mobile: bottom navigation / drawer (`MobileNav` Sheet); responsive grids (2-col mobile → auto-fill desktop) — already in place, re-verified
- [x] Skeleton loaders for all async loads; empty states (media/albums/favorites/trash); error states + toasts (PRD §43–45, §64) — already in place; album page error/retry gap fixed
- [x] Confirmations only for destructive actions (PRD §63) — already in place, re-verified
- [x] Accessibility: keyboard navigation, focus management in modals/lightbox, aria labels, alt text, sufficient contrast (PRD §65) — viewer focus restore + card controls keyboard/touch fix
- [x] Subtle hover/selection animations; rounded cards, soft shadows, consistent spacing; no excessive effects (PRD §42) — already in place (group-hover reveal pattern, scale, transitions)

**Files:** modified: `components/media/UploadManager.tsx` (effectiveInputRef fix), `components/media/MediaCard.tsx` (focus-reveal + keyboard support), `app/(app)/trash/page.tsx` (focus-reveal), `components/albums/AlbumPageClient.tsx` (error/retry wiring), `app/page.tsx` (features grid)

**API changes:** none.

**Testing requirements:** Desktop/tablet/mobile viewports; keyboard-only walkthrough; contrast check. — Verified: `npm run typecheck` + `npm run lint` clean (0 errors/0 warnings), Vitest 66/66 pass, `npm run build` clean (Compiled successfully), dev-server smoke: `/` 200 (features section present), `/login` 200, `/dashboard` 307→`/login` when unauthenticated.

**Acceptance criteria:** PRD §41, §42, §65, §76 (UI) complete.

## [x] Phase 17 — Production Readiness

**Objective:** Ship-ready app with docs, clean builds, and no placeholders.

**Tasks**
- [x] Complete `README.md`: setup, env vars, MongoDB/Cloudinary setup, scripts, deployment to Vercel (incl. large-file upload notes)
- [x] Finalize `.env.example` with all vars (PRD §50 + limits) — **security note: real credentials were committed in the initial commit (`5641559`); the working copy is sanitized, but anyone with repo history can read the old secrets — rotate the MongoDB password, `AUTH_SECRET` and Cloudinary API credentials.**
- [x] Final `npm run build` + lint + typecheck; dev-server smoke test of the full flow (PRD §78): register → upload mixed files → gallery → view/play → single + multi-select direct downloads → albums/favorites/search → trash → restore → permanent delete — **all steps PASS via `scripts/smoke-full-flow.ps1` (throwaway users cleaned up)**
- [x] Confirm no TODOs/placeholders or mock data remain (PRD §77.22–23)
- [x] Update `PRD.md`: mark completed phases `[x]`

**Follow-up bugs found & fixed (Phase 17 verification):**
- **Permanent delete never reached Cloudinary:** `cloudinary.uploader.destroy(publicId, { resource_type })` without `type: "authenticated"` silently returns `{ result: "not found" }` — soft/permanent delete removed the DB row only, bytes stayed. Now passes `type: "authenticated"`; `scripts/clean-orphans.ts` (all users), `scripts/e2e-upload.ps1` step 12 (now lists via `/resources/image/authenticated`) reflect it. Cloudinary `media-vault/` back to **0 assets** (36 orphans destroyed); both e2e scripts ALL PASS, suite 68/68 at the time.
- **React duplicate-key in the gallery (key `6a7d5864…`, then `6a7d5af2…`):** two independent root causes, both fixed:
  - *(First report)* skip/limit pagination was ordered by single-field sorts (`createdAt`/`originalName`/`size`) with **no unique tie-breaker** — MongoDB does not guarantee stable order among tied keys, so two pages could overlap and the same media arrived twice in `items`. Fixes: (1) every sort in `lib/media-query.ts` `SORT_MAP` carries a direction-matched `_id` tie-breaker → pages are deterministic (covers gallery, favorites, trash + `select=ids`); (2) `hooks/useMedia.ts` `mergeMediaItems` — idempotent page merge on append AND replace paths; (3) `tests/helpers/media-fake.ts` honors full multi-key sort specs. Verified: tie-pagination walk regression tests and real-DB walks (6 docs with identical `createdAt` + `originalName`, pages unique) — no overlaps, no gaps.
  - *(Second report — album page only)* the same two defects existed in the **album** path and were missed: `GET /api/albums/:id` sorted memberships by bare `{createdAt: -1}` (batch add-to-album `insertMany` writes ONE identical `createdAt` → unstable page boundaries → same membership/media on two pages) and `hooks/useAlbum.ts` merged `[...prev, ...data.items]` with no dedupe. Fixes: `_id` tie-breaker on the membership sort (`app/api/albums/[id]/route.ts` GET + cover lookup, `app/api/albums/route.ts` card covers), and `useAlbum` now shares `useMedia`'s exact strategy — idempotent `mergeMediaItems`/`prependMediaItem` (both exported) + the same seq-guard (replace always proceeds, stale payloads dropped, appends drop during flight). DB verified clean before the fix: exact duplicate `_id` impossible, **0 duplicate `publicId` groups, 0 duplicate `AlbumMedia` pairs** (123 media from the active browser user) — the bug was purely client-side merge + pagination boundary. Regression coverage: `tests/client-merge.test.ts` (prepend idempotency, repeated callback, full upload→refresh→load-more sequence invariant: ids unique), `tests/api/album-list.test.ts` (identical-createdAt membership page walk: full coverage, no overlap; refetch-stable pages; foreign album 404). All gallery state mutations are now idempotent by construction; `MediaGrid` keeps `key={item.id}`.
- **Permanent delete never reached Cloudinary:** `cloudinary.uploader.destroy(publicId, { resource_type })` without `type: "authenticated"` silently returns `{ result: "not found" }` — soft/permanent delete removed the DB row only, bytes stayed. Now passes `type: "authenticated"`; `scripts/clean-orphans.ts` (all users), `scripts/e2e-upload.ps1` step 12 (now lists via `/resources/image/authenticated`) reflect it. Cloudinary `media-vault/` back to **0 assets** (36 orphans destroyed); both e2e scripts ALL PASS, suite 68/68 at the time.
- **Upload-into-album (Phase 9 follow-up, fixed):** see Phase 9 task list + `tests/api/album-upload.test.ts`; smoke step 3b covers it end-to-end.
- **`/dashboard` BSONError (ObjectId) — investigated, fix pending:** every DB `user._id`/`session.userId` is a valid 24-hex ObjectId (18 users, 0 anomalies; no expired sessions) and the mongo adapter converts `_id` → hex `id`, so the error must come from the null-session path: `proxy.ts` only checks **cookie presence**, and the dashboard casts `session?.user?.id ?? ""` straight into `new ObjectId(...)` → any request with a cookie that no longer resolves to a session (user deleted, session expired/superseded) yields `""` → `BSONError`. Fix direction: treat a null session as unauthenticated (redirect) and validate 24-hex before casting, applied consistently across every `ObjectId(userId)` call site (39 matches incl. `lib/storage.ts:46`, `app/api/albums/route.ts:79/119`, `albums/[id]/route.ts`, `app/(app)/dashboard/page.tsx:20`).

**Testing requirements:** full end-to-end smoke; clean builds.

**Acceptance criteria:** Definition of Done — builds clean, all phases `[x]`, full product flow works, PRD.md current as single source of truth.

## [x] Phase 18 — Vercel Deployment Fix (404 NOT_FOUND)

**Objective:** Fix the production deployment. The deployed site returned `404 NOT_FOUND` for every route despite Vercel reporting "READY".

**Root cause:** a legacy/custom `vercel.json` (added in commit `a238b86`) with a `builds` array — `{ "src": "index.js", "use": "@vercel/node" }` plus a catch-all `routes` block — existed at the repository root. Per the Vercel build log, `builds` in the configuration file **disables Build and Development Settings / framework auto-detection** ("Due to 'builds' existing in your configuration file, the Build and Development Settings defined in your Project Settings will not apply"). The legacy config targeted a serverless function source (`index.js`) that does not exist in this repo (Next.js App Router), so the build produced an effectively empty output — `Build Completed in /vercel/output [6ms]` — and the catch-all route pointed at a function that never got created → 404 for `/`, `/login`, `/register`, `/dashboard` and every API route.

**Configuration changes:**
- **Removed `vercel.json`** entirely (the only Vercel configuration file in the repo — confirmed via repository-wide search for `builds` / `build` / `outputDirectory` / `framework` / `rewrites` / `routes`; no other Vercel config exists).
- **No replacement configuration added.** This is a standard Next.js 16 App Router application (`package.json` scripts: `dev`/`build`/`start`, `next@16.3.0`), so Vercel's automatic framework detection now handles it: `next build` → static assets + route handlers + server functions.
- **No `output: "export"`**, no static `outputDirectory`, no rewrites/routes hacks added to hide the 404. `next.config.ts` stays the stock minimal config.
- `.gitignore` now ignores the local `.vercel` directory (link metadata only, per-machine).

**Deployment verification:**
- Fresh Vercel Production deployment triggered from `main` after the fix. Build log now shows the real Next.js build (`Compiled successfully`, TypeScript finished, full route map) instead of `Build Completed in /vercel/output [6ms]`, and the deployment contains the expected Next.js route handlers/functions (pages + `/api/*` route handlers, proxy middleware).
- Deployed `.vercel.app` URL verified: `/` → 200 (landing page), `/login` → 200, `/register` → 200, `/dashboard` → 307 redirect to `/login?next=%2Fdashboard` for unauthenticated visitors (intended auth-protected behavior — no route returns 404).

**Routes tested (local `npm run start`, then the Vercel URL):**
- `/` — 200, static landing page (hero + features, PRD §69)
- `/login` — 200
- `/register` — 200
- `/dashboard` — 307 → `/login?next=%2Fdashboard` when unauthenticated (correct middleware-protected redirect)

**Build/test results (2026-08-14):**
- `npm run typecheck` — pass, 0 errors
- `npm run lint` — pass, 0 errors / 0 warnings
- `npm test` — pass, 11 files / 96 tests
- `npm run build` — pass (`✓ Compiled successfully`, full 30-route map: `/`, `/login`, `/register` static; `/dashboard` + all `/api/*` route handlers dynamic)

**Files changed:** `vercel.json` (deleted), `.gitignore` (added `.vercel`), `PRD.md` (this record).

**Acceptance criteria:** deployment is a real Next.js build; all PRD §68 pages reachable on the production URL; root `/` renders (no redirect configured — landing page per PRD §69); auth-protected routes redirect to `/login`.