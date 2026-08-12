import { beforeEach, describe, expect, it, vi } from "vitest";
import { type FakeMediaDoc, type FakeMediaStore } from "../helpers/media-fake";
import { jsonRequest, MISSING_ID, setSession, TEST_USER_A, TEST_USER_B } from "../helpers/session";
import { updateStorageUsed } from "@/lib/storage";

const media = vi.hoisted(() => ({ store: null as FakeMediaStore | null }));
vi.mock("@/models/Media", async () => {
  const { makeFakeMedia } = await import("../helpers/media-fake");
  media.store = makeFakeMedia();
  return { Media: media.store };
});

const { POST: bulkFavorite } = await import("@/app/api/media/bulk-favorite/route");
const { POST: bulkTrash } = await import("@/app/api/media/bulk-trash/route");

const URL = "http://localhost/api/media/bulk-";
let a1: FakeMediaDoc;
let a2: FakeMediaDoc;
let b1: FakeMediaDoc;

describe("bulk actions (all-or-nothing, PRD §60)", () => {
  beforeEach(() => {
    media.store!.reset();
    vi.mocked(updateStorageUsed).mockClear();
    setSession(TEST_USER_A);
    a1 = media.store!.seed({ publicId: "media-vault/a/a1.jpg", userId: TEST_USER_A.id, size: 100 });
    a2 = media.store!.seed({ publicId: "media-vault/a/a2.png", userId: TEST_USER_A.id, size: 200 });
    b1 = media.store!.seed({ publicId: "media-vault/b/b1.jpg", userId: TEST_USER_B.id, size: 300 });
  });

  it("rejects unauthenticated requests", async () => {
    setSession(null);
    const res = await bulkFavorite(jsonRequest(`${URL}favorite`, {
      method: "POST",
      body: JSON.stringify({ ids: [a1._id], favorite: true }),
    }));
    expect(res.status).toBe(401);
  });

  it("rejects empty selections", async () => {
    const res = await bulkFavorite(jsonRequest(`${URL}favorite`, {
      method: "POST",
      body: JSON.stringify({ ids: [] }),
    }));
    expect(res.status).toBe(400);
  });

  it("400s when any id is malformed", async () => {
    const res = await bulkTrash(jsonRequest(`${URL}trash`, {
      method: "POST",
      body: JSON.stringify({ ids: [a1._id, "junk"] }),
    }));
    expect(res.status).toBe(400);
    expect(a1.isDeleted).toBe(false);
  });

  it("rejects a mixed selection entirely (some items unavailable)", async () => {
    const res = await bulkFavorite(jsonRequest(`${URL}favorite`, {
      method: "POST",
      body: JSON.stringify({ ids: [a1._id, b1._id], favorite: true }),
    }));
    expect(res.status).toBe(403);
    await expect(res.json()).resolves.toEqual({ error: "Some items are unavailable" });
    expect(a1.isFavorite).toBe(false);
    expect(b1.isFavorite).toBe(false);
  });

  it("rejects selections containing absent ids without partial processing", async () => {
    const res = await bulkTrash(jsonRequest(`${URL}trash`, {
      method: "POST",
      body: JSON.stringify({ ids: [a1._id, MISSING_ID] }),
    }));
    expect(res.status).toBe(403);
    expect(a1.isDeleted).toBe(false);
    expect(vi.mocked(updateStorageUsed)).not.toHaveBeenCalled();
  });

  it("marks every selected item as favorite", async () => {
    const res = await bulkFavorite(jsonRequest(`${URL}favorite`, {
      method: "POST",
      body: JSON.stringify({ ids: [a1._id, a2._id], favorite: true }),
    }));
    expect(res.status).toBe(200);
    expect((await res.json()).updated).toBe(2);
    expect(a1.isFavorite).toBe(true);
    expect(a2.isFavorite).toBe(true);
    expect(b1.isFavorite).toBe(false);
  });

  it("unfavorites when favorite=false", async () => {
    a1.isFavorite = true;
    a2.isFavorite = true;
    const res = await bulkFavorite(jsonRequest(`${URL}favorite`, {
      method: "POST",
      body: JSON.stringify({ ids: [a1._id, a2._id], favorite: false }),
    }));
    expect(res.status).toBe(200);
    expect(a1.isFavorite).toBe(false);
    expect(a2.isFavorite).toBe(false);
  });

  it("trashes every selected item and decrements storage by the sum", async () => {
    const res = await bulkTrash(jsonRequest(`${URL}trash`, {
      method: "POST",
      body: JSON.stringify({ ids: [a1._id, a2._id] }),
    }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.trashed).toBe(2);
    expect(body.freed).toBe(300);
    expect(a1.isDeleted).toBe(true);
    expect(a2.isDeleted).toBe(true);
    expect(vi.mocked(updateStorageUsed)).toHaveBeenCalledWith(TEST_USER_A.id, -300);
  });

  it("does not let a user trash another user's media via bulk", async () => {
    const res = await bulkTrash(jsonRequest(`${URL}trash`, {
      method: "POST",
      body: JSON.stringify({ ids: [a1._id, b1._id] }),
    }));
    expect(res.status).toBe(403);
    expect(b1.isDeleted).toBe(false);
    expect(vi.mocked(updateStorageUsed)).not.toHaveBeenCalled();
  });
});