import { beforeEach, describe, expect, it, vi } from "vitest";
import { type FakeMediaDoc, type FakeMediaStore } from "../helpers/media-fake";
import { setSession, TEST_USER_A, TEST_USER_B } from "../helpers/session";
import { destroyAsset } from "@/lib/cloudinary";
import { updateStorageUsed } from "@/lib/storage";
import { AlbumMedia } from "@/models/AlbumMedia";

const media = vi.hoisted(() => ({ store: null as FakeMediaStore | null }));
vi.mock("@/models/Media", async () => {
  const { makeFakeMedia } = await import("../helpers/media-fake");
  media.store = makeFakeMedia();
  return { Media: media.store };
});

const { DELETE: softDelete } = await import("@/app/api/media/[id]/route");
const { POST: restore } = await import("@/app/api/trash/[id]/restore/route");
const { DELETE: permanentDelete } = await import("@/app/api/trash/[id]/route");
const { GET: listTrash } = await import("@/app/api/trash/route");

const BASE = "http://localhost/api";
let mine: FakeMediaDoc;

function del(id: string): Promise<Response> {
  return softDelete(new Request(`${BASE}/media/${id}`, { method: "DELETE" }), {
    params: Promise.resolve({ id }),
  });
}

function restoreReq(id: string): Promise<Response> {
  return restore(new Request(`${BASE}/trash/${id}/restore`, { method: "POST" }), {
    params: Promise.resolve({ id }),
  });
}

function permanentDel(id: string): Promise<Response> {
  return permanentDelete(new Request(`${BASE}/trash/${id}`, { method: "DELETE" }), {
    params: Promise.resolve({ id }),
  });
}

describe("soft delete → trash → restore → permanent delete", () => {
  beforeEach(() => {
    media.store!.reset();
    vi.mocked(updateStorageUsed).mockClear();
    vi.mocked(destroyAsset).mockClear();
    vi.mocked(AlbumMedia.deleteMany).mockClear();
    setSession(TEST_USER_A);
    mine = media.store!.seed({
      publicId: "media-vault/a/photo.jpg",
      userId: TEST_USER_A.id,
      size: 5000,
    });
  });

  describe("DELETE /api/media/[id] (soft delete)", () => {
    it("rejects unauthenticated requests", async () => {
      setSession(null);
      const res = await del(mine._id);
      expect(res.status).toBe(401);
    });

    it("400s on a malformed id", async () => {
      const res = await del("bad-id");
      expect(res.status).toBe(400);
    });

    it("404s for another user's media", async () => {
      const other = media.store!.seed({
        publicId: "media-vault/b/b.jpg",
        userId: TEST_USER_B.id,
      });
      const res = await del(other._id);
      expect(res.status).toBe(404);
      expect(other.isDeleted).toBe(false);
    });

    it("moves live media to trash and frees storage", async () => {
      const res = await del(mine._id);
      expect(res.status).toBe(200);
      expect(mine.isDeleted).toBe(true);
      expect(mine.deletedAt).toBeInstanceOf(Date);
      expect(vi.mocked(updateStorageUsed)).toHaveBeenCalledWith(TEST_USER_A.id, -5000);
    });

    it("is idempotent-safe: a second delete 404s (already trashed)", async () => {
      await del(mine._id);
      const res = await del(mine._id);
      expect(res.status).toBe(404);
      expect(vi.mocked(updateStorageUsed)).toHaveBeenCalledTimes(1);
    });
  });

  describe("POST /api/trash/[id]/restore", () => {
    it("404s for live media (not in trash)", async () => {
      const res = await restoreReq(mine._id);
      expect(res.status).toBe(404);
    });

    it("404s for another user's trashed media", async () => {
      const other = media.store!.seed({
        publicId: "media-vault/b/b.jpg",
        userId: TEST_USER_B.id,
        isDeleted: true,
        deletedAt: new Date(),
      });
      const res = await restoreReq(other._id);
      expect(res.status).toBe(404);
      expect(other.isDeleted).toBe(true);
    });

    it("restores trashed media and re-adds storage", async () => {
      mine.isDeleted = true;
      mine.deletedAt = new Date();
      const res = await restoreReq(mine._id);
      expect(res.status).toBe(200);
      expect(mine.isDeleted).toBe(false);
      expect(mine.deletedAt).toBeNull();
      expect(vi.mocked(updateStorageUsed)).toHaveBeenCalledWith(TEST_USER_A.id, 5000);
    });
  });

  describe("DELETE /api/trash/[id] (permanent)", () => {
    it("404s for live media — only trash can be purged", async () => {
      const res = await permanentDel(mine._id);
      expect(res.status).toBe(404);
      expect(vi.mocked(destroyAsset)).not.toHaveBeenCalled();
      expect(media.store!.docs).toContain(mine);
    });

    it("permanently deletes trashed media: asset, album refs, record", async () => {
      mine.isDeleted = true;
      mine.deletedAt = new Date();
      const res = await permanentDel(mine._id);
      expect(res.status).toBe(200);
      expect(vi.mocked(destroyAsset)).toHaveBeenCalledWith("media-vault/a/photo.jpg", "image");
      expect(vi.mocked(AlbumMedia.deleteMany)).toHaveBeenCalledWith({
        mediaId: { $in: [mine._id] },
      });
      expect(media.store!.docs).not.toContain(mine);
    });
  });

  describe("GET /api/trash", () => {
    beforeEach(() => {
      media.store!.reset();
      mine = media.store!.seed({
        publicId: "media-vault/a/t.jpg",
        userId: TEST_USER_A.id,
        isDeleted: true,
        deletedAt: new Date(),
      });
      media.store!.seed({ publicId: "media-vault/a/live.jpg", userId: TEST_USER_A.id });
      media.store!.seed({
        publicId: "media-vault/b/b-t.jpg",
        userId: TEST_USER_B.id,
        isDeleted: true,
        deletedAt: new Date(),
      });
    });

    it("lists only the caller's trashed items", async () => {
      const res = await listTrash(new Request(`${BASE}/trash`));
      const body = await res.json();
      expect(body.total).toBe(1);
      expect(body.items[0].publicId).toBe("media-vault/a/t.jpg");
    });

    it("opportunistically purges items past the retention window", async () => {
      const expired = media.store!.seed({
        publicId: "media-vault/a/old.jpg",
        userId: TEST_USER_A.id,
        isDeleted: true,
        deletedAt: new Date("2020-01-01"),
      });
      const res = await listTrash(new Request(`${BASE}/trash`));
      expect(res.status).toBe(200);
      expect(media.store!.docs).not.toContain(expired);
      expect(mine.isDeleted).toBe(true); // recent item survives
    });
  });
});