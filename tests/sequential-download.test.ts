import { describe, expect, it, vi } from "vitest";
import {
  BETWEEN_DOWNLOADS_MS,
  filenameFromDisposition,
  runDownloadQueue,
  type DownloadProgress,
} from "@/hooks/useSequentialDownload";

function okResponse(name: string, body = "DATA"): Response {
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="x"; filename*=UTF-8''${encodeURIComponent(name)}`,
    },
  });
}

function makeDeps(overrides: { fetchFn?: typeof fetch } = {}) {
  const fetchFn =
    overrides.fetchFn ?? vi.fn<typeof fetch>(async () => new Response("DATA", { status: 200 }));
  const toBlobUrl = vi.fn((blob: Blob) => `blob:${blob.size}`);
  const revokeUrl = vi.fn();
  const clickAnchor = vi.fn();
  const delay = vi.fn<(ms: number) => Promise<void>>(async () => {});
  return { fetchFn, toBlobUrl, revokeUrl, clickAnchor, delay };
}

describe("filenameFromDisposition (RFC 5987)", () => {
  it("parses the filename* parameter", () => {
    expect(
      filenameFromDisposition(`attachment; filename="x"; filename*=UTF-8''r%C3%A9sum%C3%A9.jpg`),
    ).toBe("résumé.jpg");
  });

  it("returns null when no filename* parameter exists", () => {
    expect(filenameFromDisposition(null)).toBeNull();
    expect(filenameFromDisposition('attachment; filename="plain.jpg"')).toBeNull();
  });
});

describe("runDownloadQueue (sequential, per-file, never a ZIP)", () => {
  it("does nothing for an empty selection", async () => {
    const deps = makeDeps();
    const onProgress = vi.fn();
    const result = await runDownloadQueue([], onProgress, deps);
    expect(result).toEqual({ ok: 0, failed: 0 });
    expect(deps.fetchFn).not.toHaveBeenCalled();
    expect(onProgress).not.toHaveBeenCalled();
  });

  it("downloads each selected file individually via its download endpoint", async () => {
    const deps = makeDeps();
    const targets = [
      { id: "aaa", name: "a.jpg" },
      { id: "bbb", name: "b.jpg" },
      { id: "ccc", name: "c.jpg" },
    ];
    const result = await runDownloadQueue(targets, () => {}, deps);

    expect(result).toEqual({ ok: 3, failed: 0 });
    expect(deps.fetchFn).toHaveBeenCalledTimes(3);
    expect(vi.mocked(deps.fetchFn).mock.calls.map(([url]) => url)).toEqual([
      "/api/media/aaa/download",
      "/api/media/bbb/download",
      "/api/media/ccc/download",
    ]);
    expect(vi.mocked(deps.clickAnchor).mock.calls.map(([, name]) => name)).toEqual([
      "a.jpg",
      "b.jpg",
      "c.jpg",
    ]);
    // No ZIP anywhere: every click is a single blob URL, one per file.
    expect(vi.mocked(deps.clickAnchor).mock.calls.map(([href]) => href)).toEqual([
      "blob:4",
      "blob:4",
      "blob:4",
    ]);
    for (const call of vi.mocked(deps.revokeUrl).mock.calls) {
      expect(call[0]).toMatch(/^blob:/);
    }
  });

  it("reports progress (done/total/currentName) before each file", async () => {
    const deps = makeDeps();
    const progress: DownloadProgress[] = [];
    const targets = [
      { id: "aaa", name: "a.jpg" },
      { id: "bbb", name: "b.jpg" },
    ];
    await runDownloadQueue(targets, (p) => progress.push(p), deps);

    expect(progress).toEqual([
      { done: 0, total: 2, currentName: "a.jpg" },
      { done: 1, total: 2, currentName: "b.jpg" },
    ]);
  });

  it("waits BETWEEN_DOWNLOADS_MS between files (browser multi-download guard)", async () => {
    const deps = makeDeps();
    const targets = [
      { id: "aaa", name: "a.jpg" },
      { id: "bbb", name: "b.jpg" },
      { id: "ccc", name: "c.jpg" },
    ];
    await runDownloadQueue(targets, () => {}, deps);
    expect(deps.delay).toHaveBeenCalledTimes(2);
    for (const call of vi.mocked(deps.delay).mock.calls) {
      expect(call[0]).toBe(BETWEEN_DOWNLOADS_MS);
    }
  });

  it("keeps the server-side filename when the endpoint provides one", async () => {
    const deps = makeDeps({
      fetchFn: vi.fn(async () => okResponse("server-name.png")),
    });
    await runDownloadQueue([{ id: "aaa", name: "client-name.png" }], () => {}, deps);
    expect(deps.clickAnchor).toHaveBeenCalledWith("blob:4", "server-name.png");
  });

  it("counts non-ok responses as failures and keeps going", async () => {
    const fetchFn = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response("gone", { status: 403 }))
      .mockResolvedValueOnce(okResponse("ok.jpg"));
    const deps = makeDeps({ fetchFn });
    const targets = [
      { id: "aaa", name: "a.jpg" },
      { id: "bbb", name: "b.jpg" },
    ];
    const result = await runDownloadQueue(targets, () => {}, deps);
    expect(result).toEqual({ ok: 1, failed: 1 });
    expect(deps.clickAnchor).toHaveBeenCalledTimes(1);
  });

  it("counts a throwing fetch as a failure and keeps going", async () => {
    const fetchFn = vi.fn<typeof fetch>()
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce(okResponse("ok.jpg"));
    const deps = makeDeps({ fetchFn });
    const targets = [
      { id: "aaa", name: "a.jpg" },
      { id: "bbb", name: "b.jpg" },
    ];
    const result = await runDownloadQueue(targets, () => {}, deps);
    expect(result).toEqual({ ok: 1, failed: 1 });
    expect(deps.clickAnchor).toHaveBeenCalledTimes(1);
  });
});
