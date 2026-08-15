"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  config,
  isSupportedImageFormat,
  isSupportedVideoFormat,
} from "@/lib/config";
import type { MediaItem } from "@/types/media";

export type UploadStatus = "queued" | "uploading" | "completed" | "failed" | "cancelled";

export interface UploadItem {
  id: string;
  file: File;
  status: UploadStatus;
  /** 0–100; uploads cap at 90 until registration completes */
  progress: number;
  error?: string;
  media?: MediaItem;
}

export interface UploadStats {
  items: UploadItem[];
  /** files actively uploading now */
  uploading: number;
  completed: number;
  failed: number;
  cancelled: number;
  /** bytes of completed files */
  doneBytes: number;
  /** total bytes of non-cancelled items */
  totalBytes: number;
  /** 0–100 overall progress */
  overall: number;
  batchBusy: boolean;
  hasFailed: boolean;
  hasCompleted: boolean;
}

const CLOUDINARY_UPLOAD_URL = (cloudName: string, resourceType: string) =>
  `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`;

interface SignResponse {
  signature: {
    cloud_name: string;
    api_key: string;
    timestamp: string;
    signature: string;
    folder: string;
    public_id: string;
    resource_type: string;
    type: string;
  };
}

interface CloudUploadResponse {
  public_id: string;
  resource_type: string;
}

function resourceTypeOf(name: string): "image" | "video" | null {
  const ext = name.includes(".") ? name.slice(name.lastIndexOf(".") + 1).toLowerCase() : "";
  if (isSupportedImageFormat(ext)) return "image";
  if (isSupportedVideoFormat(ext)) return "video";
  return null;
}

function uploadWithProgress(
  url: string,
  form: FormData,
  onProgress: (ratio: number) => void,
  signal: { aborted: boolean; abort: (() => void) | null },
): Promise<CloudUploadResponse> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    signal.abort = () => xhr.abort();
    xhr.open("POST", url);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(e.loaded / e.total);
    };
    xhr.onload = () => {
      if (signal.aborted) return;
      let body: unknown = null;
      try {
        body = JSON.parse(xhr.responseText);
      } catch {
        /* not JSON */
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(body as CloudUploadResponse);
      } else {
        const msg =
          (body as { error?: { message?: string } } | null)?.error?.message ??
          `Upload failed (HTTP ${xhr.status})`;
        reject(new Error(msg));
      }
    };
    xhr.onerror = () => {
      if (!signal.aborted) reject(new Error("Network error during upload"));
    };
    xhr.onabort = () => {
      if (!signal.aborted) reject(new Error("Upload aborted"));
    };
    xhr.send(form);
  });
}

export function useUpload(onUploaded?: (media: MediaItem) => void, albumId?: string) {
  const [items, setItems] = useState<UploadItem[]>([]);
  const [batchBusy, setBatchBusy] = useState(false);
  const itemsRef = useRef<UploadItem[]>([]);
  const onUploadedRef = useRef(onUploaded);
  const running = useRef(false);
  const signals = useRef(new Map<string, { aborted: boolean; abort: (() => void) | null }>());

  useEffect(() => {
    onUploadedRef.current = onUploaded;
  }, [onUploaded]);

  // `itemsRef` is the authoritative list, updated synchronously at the call
  // site. It must NOT be mutated inside the setItems updater: React only
  // invokes updaters eagerly when the fiber has no pending work, so the ref
  // could lag behind (queue readers like processQueue would then miss
  // freshly added items and leave them stuck in "queued" forever).
  const setItemsAll = useCallback((updater: (prev: UploadItem[]) => UploadItem[]) => {
    const next = updater(itemsRef.current);
    itemsRef.current = next;
    setItems(next);
  }, []);

  const patchItem = useCallback(
    (id: string, patch: Partial<UploadItem>) => {
      setItemsAll((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));
    },
    [setItemsAll],
  );

  const uploadOne = useCallback(
    async (item: UploadItem) => {
      const signal = signals.current.get(item.id) ?? {
        aborted: false,
        abort: null,
      };
      signals.current.set(item.id, signal);
      try {
        patchItem(item.id, { status: "uploading", progress: 0, error: undefined });

        const batchCount = itemsRef.current.filter((i) => i.status !== "cancelled").length;
        const signRes = await fetch("/api/media/upload/sign", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            originalName: item.file.name,
            size: item.file.size,
            count: batchCount,
          }),
        });
        if (signal.aborted) return;
        if (!signRes.ok) {
          const body = (await signRes.json().catch(() => null)) as { error?: string } | null;
          throw new Error(body?.error ?? `Sign failed (HTTP ${signRes.status})`);
        }
        const { signature } = (await signRes.json()) as SignResponse;
        if (!signature?.public_id) throw new Error("Missing signature payload");

        const form = new FormData();
        form.append("file", item.file);
        for (const [k, v] of Object.entries(signature)) form.append(k, v);

        const cloudRes = await uploadWithProgress(
          CLOUDINARY_UPLOAD_URL(signature.cloud_name, signature.resource_type),
          form,
          (ratio) => patchItem(item.id, { progress: Math.round(ratio * 90) }),
          signal,
        );
        if (signal.aborted) return;

        const registerRes = await fetch("/api/media", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            publicId: cloudRes.public_id,
            type: signature.resource_type,
            originalName: item.file.name,
            ...(albumId ? { albumId } : {}),
          }),
        });
        if (signal.aborted) return;
        if (!registerRes.ok) {
          const body = (await registerRes.json().catch(() => null)) as { error?: string } | null;
          throw new Error(body?.error ?? `Registration failed (HTTP ${registerRes.status})`);
        }
        const { media } = (await registerRes.json()) as { media: MediaItem };
        if (signal.aborted) return;
        patchItem(item.id, { status: "completed", progress: 100, media });
        onUploadedRef.current?.(media);
      } catch (err) {
        if (signal.aborted) return;
        patchItem(item.id, {
          status: "failed",
          progress: 0,
          error: err instanceof Error ? err.message : "Upload failed",
        });
      } finally {
        signal.abort = null;
      }
    },
    [patchItem, albumId],
  );

  const processQueue = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    setBatchBusy(true);
    try {
      for (;;) {
        const next = itemsRef.current.find(
          (i) => i.status === "queued" && !signals.current.get(i.id)?.aborted,
        );
        if (!next) break;
        await uploadOne(next);
      }
    } finally {
      running.current = false;
      setBatchBusy(false);
    }
  }, [uploadOne]);

  const addFiles = useCallback(
    (files: File[]) => {
      if (!files.length) return;
      const batchCount = itemsRef.current.filter((i) => i.status !== "cancelled").length;
      const room = Math.max(0, config.maxFilesPerBatch - batchCount);
      const accepted = files.slice(0, room);

      const newItems: UploadItem[] = accepted.map((file) => {
        const type = resourceTypeOf(file.name);
        const limit =
          type === "video"
            ? config.maxVideoSizeMb * 1024 ** 2
            : config.maxImageSizeMb * 1024 ** 2;
        const error =
          !type
            ? "Unsupported file type"
            : file.size > limit
              ? `Exceeds ${type === "video" ? config.maxVideoSizeMb : config.maxImageSizeMb} MB limit`
              : undefined;
        return {
          id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`,
          file,
          status: error ? "failed" : "queued",
          progress: 0,
          error,
        };
      });

      setItemsAll((prev) => [...prev, ...newItems]);
      void processQueue();
    },
    [processQueue, setItemsAll],
  );

  const retryItem = useCallback(
    (id: string) => {
      patchItem(id, { status: "queued", progress: 0, error: undefined });
      signals.current.set(id, { aborted: false, abort: null });
      void processQueue();
    },
    [patchItem, processQueue],
  );

  const retryAll = useCallback(() => {
    let changed = false;
    for (const item of itemsRef.current) {
      if (item.status === "failed") {
        patchItem(item.id, { status: "queued", progress: 0, error: undefined });
        signals.current.set(item.id, { aborted: false, abort: null });
        changed = true;
      }
    }
    if (changed) void processQueue();
  }, [patchItem, processQueue]);

  const cancelItem = useCallback(
    (id: string) => {
      const signal = signals.current.get(id);
      if (signal) signal.aborted = true;
      signal?.abort?.();
      const item = itemsRef.current.find((i) => i.id === id);
      if (item && item.status !== "completed") {
        patchItem(id, { status: "cancelled", progress: 0 });
      }
      if (signal) signal.abort = null;
    },
    [patchItem],
  );

  const removeItem = useCallback(
    (id: string) => {
      cancelItem(id);
      setItemsAll((prev) => prev.filter((i) => i.id !== id));
      signals.current.delete(id);
    },
    [cancelItem, setItemsAll],
  );

  const clearCompleted = useCallback(() => {
    setItemsAll((prev) => prev.filter((i) => i.status !== "completed"));
  }, [setItemsAll]);

  const stats: UploadStats = (() => {
    let uploading = 0;
    let completed = 0;
    let failed = 0;
    let cancelled = 0;
    let doneBytes = 0;
    let totalBytes = 0;
    for (const i of items) {
      if (i.status === "uploading") uploading += 1;
      if (i.status === "completed") {
        completed += 1;
        doneBytes += i.file.size;
      }
      if (i.status === "failed") failed += 1;
      if (i.status === "cancelled") {
        cancelled += 1;
        continue;
      }
      totalBytes += i.file.size;
    }
    const overall =
      totalBytes > 0
        ? Math.min(100, Math.round((doneBytes / totalBytes) * 100))
        : 0;
    return {
      items,
      uploading,
      completed,
      failed,
      cancelled,
      doneBytes,
      totalBytes,
      overall,
      batchBusy,
      hasFailed: failed > 0,
      hasCompleted: completed > 0,
    };
  })();

  return { stats, addFiles, retryItem, retryAll, cancelItem, removeItem, clearCompleted };
}