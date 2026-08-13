import { beforeEach, describe, expect, it, vi } from "vitest";
import { type FakeMediaStore } from "../helpers/media-fake";
import { setSession, TEST_USER_A, TEST_USER_B } from "../helpers/session";

const media = vi.hoisted(() => ({ store: null as FakeMediaStore | null }));
vi.mock("@/models/Media", async () => {
  const { makeFakeMedia } = await import("../helpers/media-fake");
  media.store = makeFakeMedia();
  return { Media: media.store };
});

const ALBUM_A = "64d000000000000000000001";

interface MembershipRow {
  _id: string;
  albumId: string;
  mediaId: string;
  createdAt: Date;
}

const albumFake = vi.hoisted(() => {
  type AlbumRow = {
    _id: string;
    userId: string;
    coverMediaId: string | null;
    createdAt: Date;
    updatedAt: Date;
  };
  const albums = new Map<string, AlbumRow>();
  let memberships: MembershipRow[] = [];

  function cmpVal(v: unknown): string | number {
    if (v instanceof Date) return v.getTime();
    if (typeof v === "number") return v;
    return String(v);
  }

  return {
    setAlbum: (doc: { _id: string; userId: string; coverMediaId: string | null }) =>
      albums.set(doc._id, {
        ...doc,
        createdAt: new Date("2026-08-13T10:00:00.000Z"),
        updatedAt: new Date("2026-08-13T10:00:00.000Z"),
      }),
    setMemberships: (rows: MembershipRow[]) => {
      memberships = rows;
    },
    rows: () => memberships,
    Album: {
      findOne: vi.fn((filter: Record<string, unknown>) => {
        const doc =
          [...albums.values()].find(
            (a) => a._id === String(filter._id) && a.userId === String(filter.userId),
          ) ?? null;
        return { lean: () => doc };
      }),
    },
    AlbumMedia: {
      find: vi.fn((filter: Record<string, unknown>) => {
        const q: Record<string, unknown> = {};
        const rows = memberships.filter((r) => r.albumId === String(filter.albumId));
        return {
          sort: (spec: Record<string, 1 | -1>) => {
            const keys = Object.entries(spec);
            q.sortSpec = spec;
            const sorted = [...rows].sort((a, b) => {
              for (const [key, dir] of keys) {
                const av = cmpVal((a as unknown as Record<string, unknown>)[key]);
                const bv = cmpVal((b as unknown as Record<string, unknown>)[key]);
                const cmp = av < bv ? -1 : av > bv ? 1 : 0;
                if (cmp !== 0) return cmp * (dir as number);
              }
              return 0;
            });
            q.rows = sorted;
            return { skip: (n: number) => { q.skip = n; return { limit: (l: number) => { q.limit = l; return { select: () => ({ lean: () => ({ exec: async () => (q.rows as MembershipRow[]).slice(q.skip as number, (q.skip as number) + (q.limit as number)) }) }) }; } }; } };
          },
        };
      }),
      countDocuments: vi.fn(async (filter: Record<string, unknown>) =>
        memberships.filter((r) => r.albumId === String(filter.albumId)).length,
      ),
      findOne: vi.fn((filter: Record<string, unknown>) => {
        const sorted = [...memberships.filter((r) => r.albumId === String(filter.albumId))];
        return {
          sort: () => ({
            select: () => ({
              lean: () => ({
                exec: async () => sorted[0] ?? null,
              }),
            }),
          }),
        };
      }),
    },
  };
});

vi.mock("@/models/Album", () => ({ Album: albumFake.Album }));
vi.mock("@/models/AlbumMedia", () => ({ AlbumMedia: albumFake.AlbumMedia }));

const { GET } = await import("@/app/api/albums/[id]/route");

const ALBUM_URL = (id: string, q = "") => `http://localhost/api/albums/${id}?${q}`;

function sameTime(): Date {
  return new Date("2026-08-13T12:00:00.000Z");
}

describe("GET /api/albums/:id (album page listing)", () => {
  beforeEach(() => {
    media.store!.reset();
    vi.mocked(albumFake.Album.findOne).mockClear();
    vi.mocked(albumFake.AlbumMedia.find).mockClear();
    vi.mocked(albumFake.AlbumMedia.countDocuments).mockClear();
    albumFake.setAlbum({ _id: ALBUM_A, userId: TEST_USER_A.id, coverMediaId: null });
    setSession(TEST_USER_A);
  });

  it("paginates memberships with identical createdAt without overlap or gaps", async () => {
    const rows: MembershipRow[] = [];
    const t = sameTime();
    for (let i = 0; i < 6; i += 1) {
      const mediaId = `64d0000000000000000000${String(i + 10)}`;
      media.store!.seed({
        _id: mediaId,
        userId: TEST_USER_A.id,
        originalName: `tie-${i}.jpg`,
      });
      rows.push({ _id: `member-${i}`, albumId: ALBUM_A, mediaId, createdAt: t });
    }
    albumFake.setMemberships(rows);

    const seen: string[] = [];
    for (let page = 1; page <= 3; page += 1) {
      const res = await GET(new Request(ALBUM_URL(ALBUM_A, `page=${page}&limit=2`)), {
        params: Promise.resolve({ id: ALBUM_A }),
      } as never);
      expect(res.status).toBe(200);
      const body = await res.json();
      seen.push(...body.items.map((m: { id: string }) => m.id));
      expect(body.hasMore).toBe(page < 3);
    }
    expect(seen).toHaveLength(6);
    expect(new Set(seen).size).toBe(6); // every media appears exactly once
  });

  it("refetching the same page returns the same items (stable boundaries)", async () => {
    const rows: MembershipRow[] = [];
    const t = sameTime();
    for (let i = 0; i < 5; i += 1) {
      const mediaId = `64d0000000000000000000${String(i + 10)}`;
      media.store!.seed({ _id: mediaId, userId: TEST_USER_A.id });
      rows.push({ _id: `member-${i}`, albumId: ALBUM_A, mediaId, createdAt: t });
    }
    albumFake.setMemberships(rows);

    const page1a = await (await GET(new Request(ALBUM_URL(ALBUM_A, "page=1&limit=2")), {
      params: Promise.resolve({ id: ALBUM_A }),
    } as never)).json();
    const page1b = await (await GET(new Request(ALBUM_URL(ALBUM_A, "page=1&limit=2")), {
      params: Promise.resolve({ id: ALBUM_A }),
    } as never)).json();
    expect(page1a.items.map((m: { id: string }) => m.id)).toEqual(
      page1b.items.map((m: { id: string }) => m.id),
    );
  });

  it("404s for an album the caller does not own", async () => {
    albumFake.setMemberships([]);
    setSession(TEST_USER_B);
    const res = await GET(new Request(ALBUM_URL(ALBUM_A)), {
      params: Promise.resolve({ id: ALBUM_A }),
    } as never);
    expect(res.status).toBe(404);
  });

  it("an uploaded member appears once in the album list (single membership)", async () => {
    const mediaId = "64d000000000000000000011";
    media.store!.seed({ _id: mediaId, userId: TEST_USER_A.id, originalName: "up.jpg" });
    albumFake.setMemberships([{ _id: "member-x", albumId: ALBUM_A, mediaId, createdAt: sameTime() }]);
    const res = await GET(new Request(ALBUM_URL(ALBUM_A, "page=1&limit=40")), {
      params: Promise.resolve({ id: ALBUM_A }),
    } as never);
    const body = await res.json();
    expect(body.album.itemCount).toBe(1);
    expect(body.items).toHaveLength(1);
    expect(body.items[0].id).toBe(mediaId);
  });
});