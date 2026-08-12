import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type FakeMediaDoc, type FakeMediaStore } from "../helpers/media-fake";
import { jsonRequest, MISSING_ID, setSession, TEST_USER_A, TEST_USER_B } from "../helpers/session";
import { getSignedMediaUrl } from "@/lib/cloudinary";

const media = vi.hoisted(() => ({ store: null as FakeMediaStore | null }));
vi.mock("@/models/Media", async () => {
  const { makeFakeMedia } = await import("../helpers/media-fake");
  media.store = makeFakeMedia();
  return { Media: media.store };
});

const { POST } = await import("@/app/api/media/bulk-download/route");

const URL = "http://localhost/api/media/bulk-download";
let a1: FakeMediaDoc;
let a2: FakeMediaDoc;

describe("POST /api/media/bulk-download (zip, all-or-nothing)", () => {
  beforeEach(() => {
    media.store!.reset();
    vi.unstubAllGlobals();
    vi.mocked(getSignedMediaUrl).mockClear();
    vi.stubGlobal("fetch", vi.fn(async () => new Response("BYTES", { status: 200 })));
    setSession(TEST_USER_A);
    a1 = media.store!.seed({
      publicId: "media-vault/a/a1.jpg",
      userId: TEST_USER_A.id,
      originalName: "a1.jpg",
    });
    a2 = media.store!.seed({
      publicId: "media-vault/a/a2.mp4",
      userId: TEST_USER_A.id,
      type: "video",
      originalName: "a2.mp4",
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("rejects unauthenticated requests", async () => {
    setSession(null);
    const res = await POST(jsonRequest(URL, {
      method: "POST",
      body: JSON.stringify({ ids: [a1._id] }),
    }));
    expect(res.status).toBe(401);
  });

  it("rejects empty selections", async () => {
    const res = await POST(jsonRequest(URL, {
      method: "POST",
      body: JSON.stringify({ ids: [] }),
    }));
    expect(res.status).toBe(400);
  });

  it("rejects selections over MAX_ZIP_ITEMS", async () => {
    const ids = Array.from({ length: 501 }, (_, i) => `64c00000000000000000000${String(i % 10)}`);
    const res = await POST(jsonRequest(URL, {
      method: "POST",
      body: JSON.stringify({ ids }),
    }));
    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toEqual({
      error: "Too many items (max 500 per download)",
    });
  });

  it("rejects a mixed selection without streaming anything", async () => {
    const other = media.store!.seed({
      publicId: "media-vault/b/b1.jpg",
      userId: TEST_USER_B.id,
    });
    const res = await POST(jsonRequest(URL, {
      method: "POST",
      body: JSON.stringify({ ids: [a1._id, other._id] }),
    }));
    expect(res.status).toBe(403);
    await expect(res.json()).resolves.toEqual({ error: "Some items are unavailable" });
    expect(vi.mocked(fetch)).not.toHaveBeenCalled();
  });

  it("rejects selections containing absent ids", async () => {
    const res = await POST(jsonRequest(URL, {
      method: "POST",
      body: JSON.stringify({ ids: [a1._id, MISSING_ID] }),
    }));
    expect(res.status).toBe(403);
    expect(vi.mocked(fetch)).not.toHaveBeenCalled();
  });

  it("streams a zip of every owned asset", async () => {
    const res = await POST(jsonRequest(URL, {
      method: "POST",
      body: JSON.stringify({ ids: [a1._id, a2._id] }),
    }));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/zip");
    expect(res.headers.get("content-disposition")).toContain("attachment");
    expect(vi.mocked(fetch)).toHaveBeenCalledTimes(2);
    const bytes = Buffer.from(await res.arrayBuffer());
    // Zip magic + entries named after the original files.
    expect(bytes.subarray(0, 2).toString()).toBe("PK");
    expect(bytes.includes(Buffer.from("a1.jpg"))).toBe(true);
    expect(bytes.includes(Buffer.from("a2.mp4"))).toBe(true);
  });

  it("502s when an asset fetch fails mid-archive", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response("nope", { status: 500 }));
    const res = await POST(jsonRequest(URL, {
      method: "POST",
      body: JSON.stringify({ ids: [a1._id, a2._id] }),
    }));
    expect(res.status).toBe(502);
  });
});