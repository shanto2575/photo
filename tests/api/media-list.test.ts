import { beforeEach, describe, expect, it, vi } from "vitest";
import { type FakeMediaStore } from "../helpers/media-fake";
import { setSession, TEST_USER_A, TEST_USER_B } from "../helpers/session";

const media = vi.hoisted(() => ({ store: null as FakeMediaStore | null }));
vi.mock("@/models/Media", async () => {
  const { makeFakeMedia } = await import("../helpers/media-fake");
  media.store = makeFakeMedia();
  return { Media: media.store };
});

const { GET } = await import("@/app/api/media/route");

const URL = "http://localhost/api/media";

describe("GET /api/media (list)", () => {
  beforeEach(() => {
    media.store!.reset();
    setSession(TEST_USER_A);
    media.store!.seed({ publicId: "media-vault/a/a1.jpg", userId: TEST_USER_A.id, originalName: "a1.jpg", createdAt: new Date("2026-01-01") });
    media.store!.seed({ publicId: "media-vault/a/a2.png", userId: TEST_USER_A.id, type: "image", format: "png", originalName: "a2.png", createdAt: new Date("2026-01-02") });
    media.store!.seed({ publicId: "media-vault/a/a3.mp4", userId: TEST_USER_A.id, type: "video", format: "mp4", originalName: "a3.mp4", createdAt: new Date("2026-01-03") });
    media.store!.seed({ publicId: "media-vault/a/trashed.jpg", userId: TEST_USER_A.id, originalName: "trashed.jpg", isDeleted: true, deletedAt: new Date() });
    media.store!.seed({ publicId: "media-vault/b/b1.jpg", userId: TEST_USER_B.id, originalName: "b1.jpg" });
  });

  it("rejects unauthenticated requests", async () => {
    setSession(null);
    const res = await GET(new Request(URL));
    expect(res.status).toBe(401);
  });

  it("lists only live media owned by the caller, newest first", async () => {
    const res = await GET(new Request(URL));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.total).toBe(3);
    expect(body.items.map((i: { publicId: string }) => i.publicId)).toEqual([
      "media-vault/a/a3.mp4",
      "media-vault/a/a2.png",
      "media-vault/a/a1.jpg",
    ]);
  });

  it("honors page/limit with hasMore", async () => {
    const res = await GET(new Request(`${URL}?limit=2&page=2`));
    const body = await res.json();
    expect(body.items).toHaveLength(1);
    expect(body.page).toBe(2);
    expect(body.limit).toBe(2);
    expect(body.hasMore).toBe(false);
  });

  it("filters by type and format", async () => {
    const res = await GET(new Request(`${URL}?type=video&format=mp4`));
    const body = await res.json();
    expect(body.total).toBe(1);
    expect(body.items[0].format).toBe("mp4");
  });

  it("searches by originalName", async () => {
    const res = await GET(new Request(`${URL}?search=a2`));
    const body = await res.json();
    expect(body.total).toBe(1);
    expect(body.items[0].publicId).toBe("media-vault/a/a2.png");
  });

  it("rejects select=ids combined with page/limit", async () => {
    const res = await GET(new Request(`${URL}?select=ids&page=1`));
    expect(res.status).toBe(400);
  });

  it("returns all ids for select=ids", async () => {
    const res = await GET(new Request(`${URL}?select=ids`));
    const body = await res.json();
    expect(body.total).toBe(3);
    expect(body.ids).toHaveLength(3);
  });

  it("paginates deterministically across tied sort keys (no overlap, no gaps)", async () => {
    const sameTime = new Date("2026-01-15T12:00:00.000Z");
    for (let i = 0; i < 5; i += 1) {
      media.store!.seed({
        publicId: `media-vault/a/tie${i}.jpg`,
        userId: TEST_USER_A.id,
        type: "image",
        format: "jpg",
        originalName: "duplicate-name.jpg",
        createdAt: sameTime,
      });
    }
    // name-asc: identical originalName — sorted deterministically by _id.
    const ids: string[] = [];
    for (let page = 1; page <= 10; page += 1) {
      const res = await GET(new Request(`${URL}?sort=name-asc&limit=2&page=${page}`));
      const body = await res.json();
      ids.push(...(body.items as { id: string }[]).map((i) => i.id));
      if (!body.hasMore) break;
    }
    expect(ids).toHaveLength(8); // a1..a3 + 5 ties: full walk, nothing dropped
    expect(new Set(ids).size).toBe(ids.length); // and nothing duplicated
    // newest: identical createdAt (same-ms batch uploads) — same guarantee.
    ids.length = 0;
    for (let page = 1; page <= 10; page += 1) {
      const res = await GET(new Request(`${URL}?page=${page}&limit=1`));
      const body = await res.json();
      ids.push(...(body.items as { id: string }[]).map((i) => i.id));
      if (!body.hasMore) break;
    }
    expect(ids).toHaveLength(8);
    expect(new Set(ids).size).toBe(ids.length);
  });
});