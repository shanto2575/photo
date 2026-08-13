import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type FakeMediaStore } from "../helpers/media-fake";
import { jsonRequest, setSession, TEST_USER_A } from "../helpers/session";
import { fetchResource, mediaFolder, type CloudinaryResourceInfo } from "@/lib/cloudinary";
import { updateStorageUsed } from "@/lib/storage";

const media = vi.hoisted(() => ({ store: null as FakeMediaStore | null }));
vi.mock("@/models/Media", async () => {
  const { makeFakeMedia } = await import("../helpers/media-fake");
  media.store = makeFakeMedia();
  return { Media: media.store };
});

const { POST } = await import("@/app/api/media/route");

const A_FOLDER = mediaFolder(TEST_USER_A.id);
const PUBLIC_ID = `${A_FOLDER}/my-photo.jpg`;

function cloudinaryInfo(overrides: Partial<CloudinaryResourceInfo> = {}): CloudinaryResourceInfo {
  return {
    publicId: PUBLIC_ID,
    bytes: 2048,
    format: "jpg",
    width: 800,
    height: 600,
    duration: null,
    resourceType: "image",
    type: "authenticated",
    createdAt: new Date().toISOString(),
    url: `https://res.cloudinary.com/test/${PUBLIC_ID}`,
    secureUrl: `https://res.cloudinary.com/test/secure/${PUBLIC_ID}`,
    ...overrides,
  };
}

describe("POST /api/media (register uploaded asset)", () => {
  beforeEach(() => {
    media.store!.reset();
    vi.mocked(fetchResource).mockReset();
    vi.mocked(fetchResource).mockResolvedValue(cloudinaryInfo());
    vi.mocked(updateStorageUsed).mockClear();
    setSession(TEST_USER_A);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("rejects unauthenticated requests", async () => {
    setSession(null);
    const res = await POST(jsonRequest("http://localhost/api/media"));
    expect(res.status).toBe(401);
    await expect(res.json()).resolves.toEqual({ error: "Unauthorized" });
  });

  it("rejects invalid JSON", async () => {
    const res = await POST(
      new Request("http://localhost/api/media", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{not json",
      }),
    );
    expect(res.status).toBe(400);
  });

  it("requires publicId", async () => {
    const res = await POST(jsonRequest("http://localhost/api/media", {
      method: "POST",
      body: JSON.stringify({ type: "image" }),
    }));
    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toEqual({ error: "publicId is required" });
  });

  it("rejects an invalid type", async () => {
    const res = await POST(jsonRequest("http://localhost/api/media", {
      method: "POST",
      body: JSON.stringify({ publicId: PUBLIC_ID, type: "audio" }),
    }));
    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toEqual({ error: "type must be image or video" });
  });

  it("rejects a publicId in another user's folder (defense-in-depth)", async () => {
    const res = await POST(jsonRequest("http://localhost/api/media", {
      method: "POST",
      body: JSON.stringify({ publicId: `media-vault/other-user/x.jpg`, type: "image" }),
    }));
    expect(res.status).toBe(403);
    await expect(res.json()).resolves.toEqual({ error: "publicId folder mismatch" });
    expect(vi.mocked(fetchResource)).not.toHaveBeenCalled();
  });

  it("404s when Cloudinary cannot resolve the asset", async () => {
    vi.mocked(fetchResource).mockRejectedValueOnce(new Error("not found"));
    const res = await POST(jsonRequest("http://localhost/api/media", {
      method: "POST",
      body: JSON.stringify({ publicId: PUBLIC_ID, type: "image" }),
    }));
    expect(res.status).toBe(404);
    await expect(res.json()).resolves.toEqual({ error: "Asset not found in Cloudinary" });
  });

  it("rejects non-authenticated assets", async () => {
    vi.mocked(fetchResource).mockResolvedValueOnce(cloudinaryInfo({ type: "upload" }));
    const res = await POST(jsonRequest("http://localhost/api/media", {
      method: "POST",
      body: JSON.stringify({ publicId: PUBLIC_ID, type: "image" }),
    }));
    expect(res.status).toBe(403);
    await expect(res.json()).resolves.toEqual({ error: "Asset must be authenticated" });
  });

  it("409s on a duplicate publicId without re-registering", async () => {
    media.store!.seed({ publicId: PUBLIC_ID, userId: TEST_USER_A.id });
    const res = await POST(jsonRequest("http://localhost/api/media", {
      method: "POST",
      body: JSON.stringify({ publicId: PUBLIC_ID, type: "image" }),
    }));
    expect(res.status).toBe(409);
    expect(media.store!.docs).toHaveLength(1);
  });

  it("registers an image and adds its size to storage", async () => {
    const res = await POST(jsonRequest("http://localhost/api/media", {
      method: "POST",
      body: JSON.stringify({ publicId: PUBLIC_ID, type: "image" }),
    }));
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.media.publicId).toBe(PUBLIC_ID);
    expect(body.media.size).toBe(2048);
    expect(body.media.width).toBe(800);
    expect(body.media.isDeleted).toBe(false);
    expect(vi.mocked(updateStorageUsed)).toHaveBeenCalledWith(TEST_USER_A.id, 2048);
    expect(media.store!.docs).toHaveLength(1);
    expect(media.store!.docs[0].publicId).toBe(PUBLIC_ID);
    expect(media.store!.docs[0].userId.toString()).toBe(TEST_USER_A.id);
  });

  it("registers a video with duration", async () => {
    vi.mocked(fetchResource).mockResolvedValueOnce(
      cloudinaryInfo({ resourceType: "video", duration: 12.5, bytes: 4096 }),
    );
    const res = await POST(jsonRequest("http://localhost/api/media", {
      method: "POST",
      body: JSON.stringify({ publicId: PUBLIC_ID, type: "video" }),
    }));
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.media.duration).toBe(12.5);
    expect(body.media.resourceType).toBe("video");
    expect(vi.mocked(updateStorageUsed)).toHaveBeenCalledWith(TEST_USER_A.id, 4096);
  });

  it("preserves the client's originalName on registration", async () => {
    const res = await POST(jsonRequest("http://localhost/api/media", {
      method: "POST",
      body: JSON.stringify({ publicId: PUBLIC_ID, type: "image", originalName: "summer vacation.jpg" }),
    }));
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.media.originalName).toBe("summer vacation.jpg");
  });

  it("sanitizes originalName (trim, cap, path separators) and falls back to publicId suffix", async () => {
    const res = await POST(jsonRequest("http://localhost/api/media", {
      method: "POST",
      body: JSON.stringify({ publicId: PUBLIC_ID, type: "image", originalName: "  a/b\\c.jpg  " }),
    }));
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.media.originalName).toBe("a_b_c.jpg");

    media.store!.reset();
    const res2 = await POST(jsonRequest("http://localhost/api/media", {
      method: "POST",
      body: JSON.stringify({ publicId: PUBLIC_ID, type: "image" }),
    }));
    expect(res2.status).toBe(201);
    expect((await res2.json()).media.originalName).toBe("my-photo.jpg");
  });
});