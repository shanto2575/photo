import { beforeEach, describe, expect, it, vi } from "vitest";
import { type FakeMediaDoc, type FakeMediaStore } from "../helpers/media-fake";
import { MISSING_ID, setSession, TEST_USER_A, TEST_USER_B } from "../helpers/session";

const media = vi.hoisted(() => ({ store: null as FakeMediaStore | null }));
vi.mock("@/models/Media", async () => {
  const { makeFakeMedia } = await import("../helpers/media-fake");
  media.store = makeFakeMedia();
  return { Media: media.store };
});

const { POST } = await import("@/app/api/media/[id]/favorite/route");
const { GET: listFavorites } = await import("@/app/api/favorites/route");

const URL = "http://localhost/api/media";
let mine: FakeMediaDoc;
let others: FakeMediaDoc;

function post(id: string): Promise<Response> {
  return POST(new Request(`${URL}/${id}/favorite`, { method: "POST" }), {
    params: Promise.resolve({ id }),
  });
}

describe("POST /api/media/[id]/favorite", () => {
  beforeEach(() => {
    media.store!.reset();
    setSession(TEST_USER_A);
    mine = media.store!.seed({ publicId: "media-vault/a/a1.jpg", userId: TEST_USER_A.id });
    others = media.store!.seed({ publicId: "media-vault/b/b1.jpg", userId: TEST_USER_B.id });
  });

  it("rejects unauthenticated requests", async () => {
    setSession(null);
    const res = await post(mine._id);
    expect(res.status).toBe(401);
  });

  it("400s on a malformed id", async () => {
    const res = await post("not-an-objectid");
    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toEqual({ error: "Invalid id" });
  });

  it("404s for an absent id (no existence leak)", async () => {
    const res = await post(MISSING_ID);
    expect(res.status).toBe(404);
  });

  it("404s for another user's media (never touches it)", async () => {
    const res = await post(others._id);
    expect(res.status).toBe(404);
    expect(others.isFavorite).toBe(false);
  });

  it("404s for trashed media", async () => {
    const trashed = media.store!.seed({
      publicId: "media-vault/a/t.jpg",
      userId: TEST_USER_A.id,
      isDeleted: true,
      deletedAt: new Date(),
    });
    const res = await post(trashed._id);
    expect(res.status).toBe(404);
  });

  it("toggles favorite on", async () => {
    const res = await post(mine._id);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.media.isFavorite).toBe(true);
    expect(mine.isFavorite).toBe(true);
  });

  it("toggles favorite back off", async () => {
    mine.isFavorite = true;
    const res = await post(mine._id);
    expect((await res.json()).media.isFavorite).toBe(false);
  });

  it("only ever toggles the caller's doc", async () => {
    mine.isFavorite = true;
    const res = await post(mine._id);
    expect(res.status).toBe(200);
    expect(others.isFavorite).toBe(false);
  });
});

describe("GET /api/favorites", () => {
  beforeEach(() => {
    media.store!.reset();
    setSession(TEST_USER_A);
    media.store!.seed({ publicId: "media-vault/a/f1.jpg", userId: TEST_USER_A.id, isFavorite: true });
    media.store!.seed({ publicId: "media-vault/a/plain.jpg", userId: TEST_USER_A.id });
    media.store!.seed({
      publicId: "media-vault/b/f2.jpg",
      userId: TEST_USER_B.id,
      isFavorite: true,
    });
  });

  it("lists only the caller's favorites", async () => {
    const res = await listFavorites(new Request("http://localhost/api/favorites"));
    const body = await res.json();
    expect(body.total).toBe(1);
    expect(body.items[0].publicId).toBe("media-vault/a/f1.jpg");
  });

  it("supports select=ids", async () => {
    const res = await listFavorites(new Request("http://localhost/api/favorites?select=ids"));
    const body = await res.json();
    expect(body.ids).toHaveLength(1);
  });
});