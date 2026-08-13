# MediaVault

**Store. Organize. View. Download.**

A private personal media storage web application inspired by Google Photos. Upload images and videos, browse them in a fast gallery, organize into albums and favorites, and download them individually or in multi-select as direct original files (no ZIP archives).

> The single source of truth for requirements and the implementation plan is **[`PRD.md`](./PRD.md)**. Read it before starting work.

## Tech Stack

- [Next.js 16](https://nextjs.org) (App Router, TypeScript, Turbopack)
- [Tailwind CSS](https://tailwindcss.com) + [shadcn/ui](https://ui.shadcn.com)
- [MongoDB](https://www.mongodb.com) + [Mongoose](https://mongoosejs.com)
- [Better Auth](https://better-auth.com) (email/password sessions)
- [Cloudinary](https://cloudinary.com) (media storage, authenticated delivery)

## Features

- Upload multiple images and videos at once with drag & drop, per-file progress, and retry
- Fast responsive gallery with lazy-loaded thumbnails, filters, sort, and search
- Fullscreen image viewer (zoom/pan) and custom video player
- Albums (many-to-many), favorites, and a Trash with restore and permanent delete
- Single-file and multi-select downloads: each original file is streamed through the server with its original filename preserved (sequential queue for selections — no ZIP)
- Light/dark/system theme, mobile navigation, keyboard-accessible UI
- Private by default: all media is stored with Cloudinary `authenticated` delivery and time-limited signed URLs

## Prerequisites

- Node.js 20+ and npm
- A [MongoDB](https://www.mongodb.com) database — local (`mongodb://127.0.0.1:27017/mediavault`) or [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
- A [Cloudinary](https://cloudinary.com) account

### MongoDB setup

1. Create a cluster (Atlas) or run MongoDB locally.
2. Create a database user with read/write access to the database (e.g. `mediavault`).
3. Copy the connection string (Atlas: *Connect → Drivers*).

### Cloudinary setup

1. In the Cloudinary Console, open **Settings → Access keys** (or *Dashboard*): copy the cloud name, API key, and API secret.
2. **Required permission:** the API key must have upload (`create`) and `destroy` permissions. Without `create`, every upload returns `403 "Request forbidden due to missing permissions (actions=[create])"`. Verify in **Settings → Security → Allowed file types/extensions/actions**, or create a dedicated API key with *Upload/Manage* enabled. The app also uses signed authenticated delivery (`type: authenticated`) — do not set the account to public delivery.
3. Optional but recommended: under **Settings → Security**, restrict the "Signed delivery" expiry and enable `sha256` signing if your account offers it (the app already signs with `sha256`).

## Getting Started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create your environment file and fill in real values (see [`.env.example`](./.env.example)):

   ```bash
   cp .env.example .env.local
   ```

3. Run the development server:

   ```bash
   npm run dev
   ```

   Open http://localhost:3000, register an account, and upload your first files.

## Scripts

| Command            | Description                          |
| ------------------ | ------------------------------------ |
| `npm run dev`      | Start the development server         |
| `npm run build`    | Production build (Turbopack)         |
| `npm run start`    | Start the production server          |
| `npm run lint`     | Run ESLint                           |
| `npm run typecheck`| Run the TypeScript compiler (`tsc --noEmit`) |
| `npm run test`     | Run the Vitest unit/API test suite   |

Additional verification scripts live in `scripts/` (run against a dev server + real Cloudinary/MongoDB):

| Script | Purpose |
| ------ | ------- |
| `test-api.ps1` | API smoke: auth, media CRUD, storage, filters, favorites |
| `test-pages.ps1` | Page smoke: dashboard/photos/videos render uploader + grid |
| `test-storage.ps1` | Storage card + `storageUsed` accounting |
| `test-trash.ps1`, `test-trash-album-refs.ps1` | Trash, restore, permanent delete, album ref cleanup |
| `test-viewer.ps1` | Viewer/download behaviors |
| `e2e-upload.ps1` | End-to-end upload pipeline (login → sign → direct upload → register → download → trash → restore → permanent delete → Cloudinary destroy) |
| `e2e-video-download.ps1` | End-to-end video upload + direct-download byte verification (single + multi-select + album, no ZIP) |
| `seed-media.ts` / `clean-seed.ts` | Seed / remove sample media docs |
| `seed-real-assets.ts` | Upload real images/videos to Cloudinary and register them |
| `perf-seed.ts` | Bulk-seed for pagination/perf checks |
| `clean-orphans.ts` | Destroy Cloudinary assets with no DB record (e.g. from aborted runs) |
| `check-db.ts` | Dump remaining media docs for the test user |

`SEED_USER_ID` (optional env) tells the seed/cleanup tools which user to operate on.

## Environment Variables

See [`.env.example`](./.env.example) for the full list with placeholders:

- `MONGODB_URI` — MongoDB connection string
- `AUTH_SECRET` — Better Auth signing secret (`openssl rand -base64 32`)
- `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` — Cloudinary credentials (API key needs upload + destroy permissions)
- `NEXT_PUBLIC_APP_URL` — the app's public origin (used by Better Auth cookies and clients)
- Limits (optional): `MAX_IMAGE_SIZE_MB` (20), `MAX_VIDEO_SIZE_MB` (500), `MAX_FILES_PER_BATCH` (50), `STORAGE_LIMIT_GB` (10), `TRASH_RETENTION_DAYS` (30)

> **Security:** never commit `.env.local`. The values in `.env.example` are placeholders — replace them all.

## Project Structure

```text
app/          # App Router pages and API route handlers
components/   # layout, media, albums, dashboard, common, ui (shadcn)
lib/          # mongodb, mongoose, cloudinary, auth, storage, utils
models/       # Mongoose schemas (Media, Album, AlbumMedia, User)
hooks/        # React hooks (useMedia, useUpload, useSelection, ...)
types/        # Shared TypeScript types
scripts/      # seed/e2e/smoke verification tooling
tests/        # Vitest suite (API routes with fake stores)
```

## Deployment

### Vercel (recommended)

1. Push the repository to GitHub/GitLab and import it into Vercel. The framework preset is Next.js — no build overrides needed.
2. Add the environment variables from [`.env.example`](./.env.example) in **Project → Settings → Environment Variables** (production + preview). Use a MongoDB Atlas URI reachable from Vercel (allow all IPs, or better, add Vercel's egress IPs) and your Cloudinary credentials.
3. Set `NEXT_PUBLIC_APP_URL` to the deployed origin (e.g. `https://mediavault.vercel.app`) — it is baked into the client bundle at build time, so redeploy after changing it.
4. Deploy. `npm run build` runs automatically; the production server (`npm run start`) is managed by Vercel.

### Large-file uploads

Videos up to **500 MB** (configurable via `MAX_VIDEO_SIZE_MB`) upload **directly from the browser to Cloudinary** using server-signed requests (`POST /api/media/upload/sign` returns the signature; the file bytes never pass through the Next.js server). This means:

- Vercel/serverless request-body limits **do not apply** to uploads.
- Only the sign request (~1 KB) and the registration request (JSON metadata) hit your server.
- Client validation mirrors the server's limits, so over-limit files are rejected in the queue before upload.

### Other hosts

Any Node.js host works: build with `npm run build`, run `npm run start`, and configure `NEXT_PUBLIC_APP_URL`, `MONGODB_URI`, `AUTH_SECRET`, and the Cloudinary vars. The app is a standard Next.js standalone deployment; no additional services (Redis, cron, queues) are required.

### Post-deploy checklist

- [ ] Register a fresh account and upload a mix of images and a video
- [ ] Play the video (poster + playback), zoom an image in the viewer
- [ ] Download a single file and a multi-select set; check the original filenames and bytes arrive as individual files
- [ ] Create an album, add media, favorite, search; trash, restore, and permanently delete
- [ ] Verify the storage card reflects uploaded bytes
- [ ] Log out; confirm unauthenticated pages redirect to `/login`
