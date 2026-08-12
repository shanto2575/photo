/**
 * Global module mocks so API-route unit tests run fully offline:
 *  - Cloudinary SDK (never configured, never called over the network)
 *  - MongoDB connections (mongoose + the Better Auth Mongo client)
 *  - Storage accounting (asserted via spies on the mocked module)
 *  - Album media refs (purge path only)
 *  - Better Auth instance (session controlled via `setSession`, see
 *    `tests/helpers/session.ts`; the catch-all auth route handler is stubbed)
 *
 * Per-test concerns live per file: `@/models/Media` is replaced by the
 * in-memory fake store from `tests/helpers/media-fake.ts`.
 *
 * NOTE: tests set their session state explicitly via `setSession` — there is
 * no global default, because setup-file hooks are not guaranteed to run
 * before the test file's own `beforeEach` hooks.
 */
import { vi } from "vitest";

vi.mock("@/lib/mongoose", () => ({
  connectToDatabase: vi.fn(async () => ({})),
}));

vi.mock("@/lib/cloudinary", () => ({
  CLOUDINARY_CLOUD_NAME: "test-cloud",
  CLOUDINARY_API_KEY: "test-key",
  mediaFolder: (userId: string) => `media-vault/${userId}`,
  createUploadSignature: vi.fn(() => ({})),
  fetchResource: vi.fn(),
  getSignedMediaUrl: vi.fn(
    (publicId: string) => `https://res.cloudinary.com/test/${publicId}`,
  ),
  imageThumbUrl: vi.fn(
    (publicId: string) => `https://res.cloudinary.com/test/thumb/${publicId}`,
  ),
  videoPosterUrl: vi.fn(
    (publicId: string) => `https://res.cloudinary.com/test/poster/${publicId}`,
  ),
  destroyAsset: vi.fn(async () => {}),
  IMAGE_THUMB_TRANSFORM: "w_400,c_fill,q_auto,f_auto",
  VIDEO_POSTER_TRANSFORM: "w_400,c_fill,so_0.5",
}));

vi.mock("@/lib/storage", () => ({
  updateStorageUsed: vi.fn(async () => {}),
  getUserStorage: vi.fn(async () => ({ storageUsed: 0, storageLimit: 0 })),
  getStorageOverview: vi.fn(async () => ({
    used: 0,
    limit: 0,
    percent: 0,
    images: 0,
    videos: 0,
  })),
}));

vi.mock("@/models/AlbumMedia", () => ({
  AlbumMedia: {
    deleteMany: vi.fn(async () => ({ deletedCount: 0 })),
  },
}));

// Session comes from `globalThis.__testSession` (see tests/helpers/session.ts).
// `handler` covers the catch-all auth route: it never reaches Better Auth.
vi.mock("@/lib/auth", () => ({
  auth: {
    handler: async () =>
      new Response("{}", {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    api: {
      // requireSession reads `session.user.id`, so wrap the test user.
      getSession: async () => {
        const user = (globalThis as { __testSession?: unknown }).__testSession;
        return user ? { user } : null;
      },
    },
  },
}));