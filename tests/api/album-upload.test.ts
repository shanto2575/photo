import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";
import { type FakeMediaStore } from "../helpers/media-fake";
import { jsonRequest, setSession, TEST_USER_A, TEST_USER_B } from "../helpers/session";
import { fetchResource, mediaFolder, type CloudinaryResourceInfo } from "@/lib/cloudinary";
import { updateStorageUsed } from "@/lib/storage";

const media = vi.hoisted(() => ({ store: null as FakeMediaStore | null }));
vi.mock("@/models/Media", async () => {
  const { makeFakeMedia } = await import("../helpers/media-fake");
  media.store = makeFakeMedia();
  return { Media: media.store };
});

const ANOTHER = vi.hoisted(() => ({
  albumDoc: null as {
    _id: string;
    userId: string;
    coverMediaId: string | null;
    save: () => Promise<unknown>;
  } | null,
}));
vi.mock("@/models/Album", () => ({
  Album: {
    findOne: vi.fn(async () => ANOTHER.albumDoc),
  },
}));

const memb = vi.hoisted(() => ({ create: vi.fn() }));
vi.mock("@/models/AlbumMedia", () => ({
  AlbumMedia: { create: (...args: unknown[]) => memb.create(...args) },
}));

const { POST } = await import("@/app/api/media/route");

const A_FOLDER = mediaFolder(TEST_USER_A.id);
const PUBLIC_ID = `${A_FOLDER}/album-photo.jpg`;
const ALBUM_ID = "64d000000000000000000001";

function cloudinaryInfo(): CloudinaryResourceInfo {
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
  };
}

describe("POST /api/media with album context (upload-into-album)", () => {
  beforeEach(() => {
    media.store!.reset();
    vi.mocked(fetchResource).mockReset();
    vi.mocked(fetchResource).mockResolvedValue(cloudinaryInfo());
    vi.mocked(updateStorageUsed).mockClear();
    vi.mocked(memb.create).mockReset();
    vi.mocked(memb.create).mockResolvedValue({});
    ANOTHER.albumDoc = {
      _id: ALBUM_ID,
      userId: TEST_USER_A.id,
      coverMediaId: null,
      save: async () => ANOTHER.albumDoc!,
    };
    setSession(TEST_USER_A);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("registers the media and creates the AlbumMedia relationship", async () => {
    const res = await POST(jsonRequest("http://localhost/api/media", {
      method: "POST",
      body: JSON.stringify({ publicId: PUBLIC_ID, type: "image", albumId: ALBUM_ID }),
    }));
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.media.id).toBeTruthy();
    expect(body.addedToAlbum).toBe(true);
    expect(memb.create).toHaveBeenCalledTimes(1);
    const [call] = vi.mocked(memb.create).mock.calls[0] as [
      { albumId: mongoose.Types.ObjectId; mediaId: mongoose.Types.ObjectId },
    ];
    expect(call.albumId.toString()).toBe(ALBUM_ID);
    expect(call.mediaId.toString()).toBe(body.media.id);
  });

  it("auto-sets the album cover when the album has none", async () => {
    const res = await POST(jsonRequest("http://localhost/api/media", {
      method: "POST",
      body: JSON.stringify({ publicId: PUBLIC_ID, type: "image", albumId: ALBUM_ID }),
    }));
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(ANOTHER.albumDoc!.coverMediaId).toBe(body.media.id);
    expect(ANOTHER.albumDoc!.save).toBeTruthy();
  });

  it("keeps an existing album cover untouched", async () => {
    ANOTHER.albumDoc!.coverMediaId = "64d000000000000000000099";
    const res = await POST(jsonRequest("http://localhost/api/media", {
      method: "POST",
      body: JSON.stringify({ publicId: PUBLIC_ID, type: "image", albumId: ALBUM_ID }),
    }));
    expect(res.status).toBe(201);
    expect(ANOTHER.albumDoc!.coverMediaId).toBe("64d000000000000000000099");
  });

  it("upload without an album never touches AlbumMedia (global gallery)", async () => {
    const res = await POST(jsonRequest("http://localhost/api/media", {
      method: "POST",
      body: JSON.stringify({ publicId: PUBLIC_ID, type: "image" }),
    }));
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.addedToAlbum).toBe(false);
    expect(memb.create).not.toHaveBeenCalled();
  });

  it("rejects an invalid albumId shape", async () => {
    const res = await POST(jsonRequest("http://localhost/api/media", {
      method: "POST",
      body: JSON.stringify({ publicId: PUBLIC_ID, type: "image", albumId: "not-an-id" }),
    }));
    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toEqual({ error: "Invalid album id" });
    expect(media.store!.docs).toHaveLength(0);
  });

  it("rejects an album the caller does not own (404, media NOT created)", async () => {
    setSession(TEST_USER_B);
    ANOTHER.albumDoc = null; // B's lookup of A's album fails
    const res = await POST(jsonRequest("http://localhost/api/media", {
      method: "POST",
      body: JSON.stringify({
        publicId: `${mediaFolder(TEST_USER_B.id)}/own-photo.jpg`,
        type: "image",
        albumId: ALBUM_ID,
      }),
    }));
    expect(res.status).toBe(404);
    await expect(res.json()).resolves.toEqual({ error: "Not found" });
    expect(media.store!.docs).toHaveLength(0);
    expect(memb.create).not.toHaveBeenCalled();
    expect(vi.mocked(updateStorageUsed)).not.toHaveBeenCalled();
  });

  it("404s for a nonexistent album without creating media", async () => {
    ANOTHER.albumDoc = null;
    const res = await POST(jsonRequest("http://localhost/api/media", {
      method: "POST",
      body: JSON.stringify({ publicId: PUBLIC_ID, type: "image", albumId: ALBUM_ID }),
    }));
    expect(res.status).toBe(404);
    expect(media.store!.docs).toHaveLength(0);
  });

  it("survives a duplicate-key race on the membership insert (E11000)", async () => {
    // Race: the add-to-album endpoint attached the media between our album
    // lookup and the membership insert — treated as already attached.
    vi.mocked(memb.create).mockRejectedValueOnce(
      new mongoose.mongo.MongoServerError({ code: 11000 } as unknown as {
        message?: string;
      }),
    );
    const res = await POST(jsonRequest("http://localhost/api/media", {
      method: "POST",
      body: JSON.stringify({ publicId: PUBLIC_ID, type: "image", albumId: ALBUM_ID }),
    }));
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(media.store!.docs).toHaveLength(1);
    expect(body.addedToAlbum).toBe(true);
  });
});