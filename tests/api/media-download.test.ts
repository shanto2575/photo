import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type FakeMediaDoc, type FakeMediaStore } from "../helpers/media-fake";
import { MISSING_ID, setSession, TEST_USER_A, TEST_USER_B } from "../helpers/session";
import { getSignedMediaUrl } from "@/lib/cloudinary";

const media = vi.hoisted(() => ({ store: null as FakeMediaStore | null }));
vi.mock("@/models/Media", async () => {
  const { makeFakeMedia } = await import("../helpers/media-fake");
  media.store = makeFakeMedia();
  return { Media: media.store };
});

const { GET } = await import("@/app/api/media/[id]/download/route");

const URL = "http://localhost/api/media";
let mine: FakeMediaDoc;

function get(id: string): Promise<Response> {
  return GET(new Request(`${URL}/${id}/download`), {
    params: Promise.resolve({ id }),
  });
}

describe("GET /api/media/[id]/download (single file)", () => {
  beforeEach(() => {
    media.store!.reset();
    vi.unstubAllGlobals();
    vi.mocked(getSignedMediaUrl).mockClear();
    setSession(TEST_USER_A);
    mine = media.store!.seed({
      publicId: "media-vault/a/photo.jpg",
      userId: TEST_USER_A.id,
      originalName: "summer vacation.jpg",
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("rejects unauthenticated requests", async () => {
    setSession(null);
    const res = await get(mine._id);
    expect(res.status).toBe(401);
  });

  it("400s on a malformed id", async () => {
    const res = await get("nope");
    expect(res.status).toBe(400);
  });

  it("404s for an absent id", async () => {
    const res = await get(MISSING_ID);
    expect(res.status).toBe(404);
  });

  it("404s for another user's media", async () => {
    const other = media.store!.seed({
      publicId: "media-vault/b/b1.jpg",
      userId: TEST_USER_B.id,
    });
    const res = await get(other._id);
    expect(res.status).toBe(404);
  });

  it("404s for trashed media", async () => {
    const trashed = media.store!.seed({
      publicId: "media-vault/a/t.jpg",
      userId: TEST_USER_A.id,
      isDeleted: true,
      deletedAt: new Date(),
    });
    const res = await get(trashed._id);
    expect(res.status).toBe(404);
  });

  it("streams the owner's asset with the original filename", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("JPEGDATA", { status: 200 })),
    );
    const res = await get(mine._id);
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("JPEGDATA");
    const disposition = res.headers.get("content-disposition") ?? "";
    expect(disposition).toContain("filename*=UTF-8''summer%20vacation.jpg");
    expect(disposition).toContain("attachment");
    expect(vi.mocked(getSignedMediaUrl)).toHaveBeenCalledWith("media-vault/a/photo.jpg", {
      resourceType: "image",
    });
    expect(vi.mocked(fetch)).toHaveBeenCalledTimes(1);
  });

  it("502s when Cloudinary delivery fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("gone", { status: 404 })),
    );
    const res = await get(mine._id);
    expect(res.status).toBe(502);
  });
});

// Original formats must come through untouched, byte-for-byte, as attachments —
// never re-encoded and never wrapped in a ZIP (PRD §22).
const FORMATS: { format: string; mime: string; resourceType: "image" | "video" }[] = [
  { format: "jpg", mime: "image/jpeg", resourceType: "image" },
  { format: "png", mime: "image/png", resourceType: "image" },
  { format: "avif", mime: "image/avif", resourceType: "image" },
  { format: "webp", mime: "image/webp", resourceType: "image" },
  { format: "mp4", mime: "video/mp4", resourceType: "video" },
];

describe.each(FORMATS)("GET /api/media/[id]/download — $format original", ({ format, mime, resourceType }) => {
  beforeEach(() => {
    media.store!.reset();
    vi.unstubAllGlobals();
    vi.mocked(getSignedMediaUrl).mockClear();
    setSession(TEST_USER_A);
    mine = media.store!.seed({
      publicId: `media-vault/a/photo.${format}`,
      userId: TEST_USER_A.id,
      type: resourceType,
      originalName: `résumé.${format}`,
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response("RAWBYTES", {
            status: 200,
            headers: { "Content-Type": mime, "Content-Length": "8" },
          }),
      ),
    );
  });

  it("serves the original bytes with the right MIME, as an attachment (no redirect)", async () => {
    const res = await get(mine._id);
    expect(res.status).toBe(200);
    expect(res.headers.get("location")).toBeNull();
    expect(res.headers.get("content-type")).toBe(mime);
    expect(await res.text()).toBe("RAWBYTES");
    const disposition = res.headers.get("content-disposition") ?? "";
    expect(disposition).toContain("attachment");
    expect(disposition).toContain(`filename*=UTF-8''r%C3%A9sum%C3%A9.${format}`);
    expect(disposition).not.toContain("application/zip");
    expect(vi.mocked(getSignedMediaUrl)).toHaveBeenCalledWith(
      `media-vault/a/photo.${format}`,
      { resourceType },
    );
    expect(vi.mocked(fetch)).toHaveBeenCalledTimes(1);
  });
});