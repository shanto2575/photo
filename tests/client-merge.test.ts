import { describe, expect, it } from "vitest";
import { mergeMediaItems, prependMediaItem } from "@/hooks/useMedia";
import type { MediaItem } from "@/types/media";

function item(id: string): MediaItem {
  return {
    id,
    userId: "user-a",
    type: "image",
    originalName: `${id}.jpg`,
    url: `https://res.cloudinary.com/test/${id}`,
    thumbnailUrl: "",
    publicId: `media-vault/user-a/${id}.jpg`,
    resourceType: "image",
    format: "jpg",
    size: 1,
    width: 1,
    height: 1,
    duration: null,
    isFavorite: false,
    isDeleted: false,
    deletedAt: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

describe("mergeMediaItems (useMedia page merge)", () => {
  it("appends a page without duplicating ids already in the list", () => {
    const a = item("a");
    const b = item("b");
    const dup = item("b");
    const c = item("c");
    const merged = mergeMediaItems([a, b], [dup, c], false);
    expect(merged.map((m) => m.id)).toEqual(["a", "b", "c"]);
  });

  it("keeps the first occurrence when a page overlaps the whole list", () => {
    const a = item("a");
    const merged = mergeMediaItems([a], [a], false);
    expect(merged).toHaveLength(1);
  });

  it("replace mode overwrites the list as-is", () => {
    const a = item("a");
    const b = item("b");
    const merged = mergeMediaItems([a, a], [b], true);
    expect(merged.map((m) => m.id)).toEqual(["b"]);
  });

  it("dedupes within the incoming page too", () => {
    const a = item("a");
    const merged = mergeMediaItems([], [a, a], false);
    expect(merged.map((m) => m.id)).toEqual(["a"]);
  });

  it("full upload→refresh→load-more sequence keeps all ids unique", () => {
    // mount: page 1 replace
    const p1 = [item("a"), item("b"), item("c"), item("d")];
    const state = mergeMediaItems([], p1, true);
    // upload completes: prepend
    const uploaded = item("new");
    const afterUpload = prependMediaItem(prependMediaItem(state, uploaded), uploaded); // callback fired twice
    expect(afterUpload.map((m) => m.id)).toEqual(["new", "a", "b", "c", "d"]);
    // load more: page 2 that overlaps page 1 (tied sort boundary) and contains the upload
    const p2 = [uploaded, item("d"), item("e")];
    const final = mergeMediaItems(afterUpload, p2, false);
    expect(final.map((m) => m.id)).toEqual(["new", "a", "b", "c", "d", "e"]);
    // invariant
    expect(new Set(final.map((m) => m.id)).size).toBe(final.length);
  });
});

describe("prependMediaItem (upload insert is idempotent)", () => {
  it("prepends a new item", () => {
    const a = item("a");
    expect(prependMediaItem([a], item("b")).map((m) => m.id)).toEqual(["b", "a"]);
  });

  it("does not insert an id that already exists (repeated callback)", () => {
    const a = item("a");
    const once = prependMediaItem([a], a);
    const twice = prependMediaItem(once, a);
    expect(twice.map((m) => m.id)).toEqual(["a"]);
    expect(twice).toHaveLength(1);
  });

  it("dedupes a stale copy already appended by a page merge", () => {
    const a = item("a");
    const withPage = mergeMediaItems([a], [a, item("b"), item("c")], false);
    const afterUpload = prependMediaItem(withPage, a);
    expect(afterUpload.map((m) => m.id)).toEqual(["a", "b", "c"]);
  });
});