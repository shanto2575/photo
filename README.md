# MediaVault

**Store. Organize. View. Download.**

A private personal media storage web application inspired by Google Photos. Upload images and videos, browse them in a fast gallery, organize into albums and favorites, and download them individually or as a ZIP.

> The single source of truth for requirements and the implementation plan is **[`PRD.md`](./PRD.md)**. Read it before starting work.

## Tech Stack

- [Next.js 16](https://nextjs.org) (App Router, TypeScript, Turbopack)
- [Tailwind CSS](https://tailwindcss.com) + [shadcn/ui](https://ui.shadcn.com)
- [MongoDB](https://www.mongodb.com) + [Mongoose](https://mongoosejs.com)
- [Better Auth](https://better-auth.com) (email/password sessions)
- [Cloudinary](https://cloudinary.com) (media storage, authenticated delivery)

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

   Open http://localhost:3000

## Scripts

| Command            | Description                          |
| ------------------ | ------------------------------------ |
| `npm run dev`      | Start the development server         |
| `npm run build`    | Production build (Turbopack)         |
| `npm run start`    | Start the production server          |
| `npm run lint`     | Run ESLint                           |
| `npm run typecheck`| Run the TypeScript compiler (`tsc --noEmit`) |

## Environment Variables

See [`.env.example`](./.env.example) for the full list: `MONGODB_URI`, `AUTH_SECRET`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `NEXT_PUBLIC_APP_URL`, plus configurable upload/storage/trash limits.

## Project Structure

```text
app/          # App Router pages and API route handlers
components/   # layout, media, albums, dashboard, common, ui (shadcn)
lib/          # mongodb, cloudinary, auth, permissions, utils
models/       # Mongoose schemas (Media, Album, AlbumMedia, User)
hooks/        # React hooks (useMedia, useUpload, useSelection, ...)
types/        # Shared TypeScript types
```

## Deployment

See the deployment section of `PRD.md` (Phase 17) and the Next.js [deployment docs](https://nextjs.org/docs/app/getting-started/deploying). Deploy target:

- [Vercel](https://vercel.com) (recommended)

Note: large video uploads (up to 500 MB) are uploaded directly from the browser to Cloudinary using server-signed requests, so serverless request-body limits do not apply.