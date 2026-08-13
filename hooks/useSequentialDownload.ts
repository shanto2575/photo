"use client";

import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";

export interface DownloadTarget {
  id: string;
  name: string;
}

export interface DownloadProgress {
  done: number;
  total: number;
  currentName: string | null;
}

export interface DownloadQueueDeps {
  fetchFn?: typeof fetch;
  toBlobUrl?: (blob: Blob) => string;
  revokeUrl?: (url: string) => void;
  clickAnchor?: (href: string, name: string) => void;
  delay?: (ms: number) => Promise<void>;
}

/** Small pause between files so the browser treats each as its own save. */
export const BETWEEN_DOWNLOADS_MS = 700;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const downloadUrl = (id: string) => `/api/media/${id}/download`;

/**
 * RFC 5987 filename* from a Content-Disposition header, when present — the
 * single-file endpoint names downloads, so the client never invents names.
 */
export function filenameFromDisposition(value: string | null): string | null {
  if (!value) return null;
  const match = /filename\*\s*=\s*(?:[^']+'')?([^;\s]+)/i.exec(value);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return null;
  }
}

/**
 * Downloads a list of files one at a time (never a ZIP): each target hits
 * `/api/media/[id]/download`, which streams the original from Cloudinary
 * server-side with an attachment filename. Real completion tracking comes
 * from awaiting each fetch; the delay between items keeps the browser's
 * multi-download prompts manageable.
 */
export async function runDownloadQueue(
  targets: DownloadTarget[],
  onProgress: (progress: DownloadProgress) => void,
  deps: DownloadQueueDeps = {},
): Promise<{ ok: number; failed: number }> {
  if (targets.length === 0) return { ok: 0, failed: 0 };
  const fetchFn = deps.fetchFn ?? fetch;
  const toBlobUrl = deps.toBlobUrl ?? ((blob: Blob) => URL.createObjectURL(blob));
  const revokeUrl = deps.revokeUrl ?? ((url: string) => URL.revokeObjectURL(url));
  const clickAnchor =
    deps.clickAnchor ??
    ((href: string, name: string) => {
      const a = document.createElement("a");
      a.href = href;
      a.download = name;
      a.click();
    });
  const delay = deps.delay ?? sleep;

  let ok = 0;
  let failed = 0;
  for (let i = 0; i < targets.length; i++) {
    const target = targets[i];
    onProgress({ done: i, total: targets.length, currentName: target.name });
    try {
      const res = await fetchFn(downloadUrl(target.id), { cache: "no-store" });
      if (!res.ok) {
        failed++;
      } else {
        const blob = await res.blob();
        const name = filenameFromDisposition(res.headers.get("content-disposition")) ?? target.name;
        const url = toBlobUrl(blob);
        try {
          clickAnchor(url, name);
        } finally {
          revokeUrl(url);
        }
        ok++;
      }
    } catch {
      failed++;
    }
    if (i < targets.length - 1) await delay(BETWEEN_DOWNLOADS_MS);
  }
  return { ok, failed };
}

/** Sequential multi-download with live progress; no-op while already running. */
export function useSequentialDownload() {
  const [progress, setProgress] = useState<DownloadProgress | null>(null);
  const running = useRef(false);

  const download = useCallback(async (targets: DownloadTarget[]) => {
    if (running.current || targets.length === 0) return 0;
    running.current = true;
    try {
      const { ok, failed } = await runDownloadQueue(targets, setProgress);
      if (failed === 0) {
        toast.success(`Downloaded ${ok} file${ok === 1 ? "" : "s"}`);
      } else {
        toast.error(`Downloaded ${ok} of ${ok + failed} (${failed} failed)`);
      }
      return ok;
    } finally {
      running.current = false;
      setProgress(null);
    }
  }, []);

  return { download, progress };
}
