"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MediaItem, MediaListResponse, MediaQuery } from "@/types/media";

interface UseMediaOptions {
  /** default = filters.limit ?? 40 */
  pageSize?: number;
  /** API base path returning MediaListResponse; default /api/media */
  endpoint?: string;
  enabled?: boolean;
}

/**
 * Merge a freshly fetched page into the item list. Idempotent: duplicates
 * inside a page and across the previous list are dropped (first occurrence
 * wins), so pagination overlap can never produce a duplicate gallery key.
 */
export function mergeMediaItems(
  prev: MediaItem[],
  incoming: MediaItem[],
  replace: boolean,
): MediaItem[] {
  const seen = new Set<string>();
  return (replace ? incoming : [...prev, ...incoming]).filter((m) => {
    if (seen.has(m.id)) return false;
    seen.add(m.id);
    return true;
  });
}

/** Insert a freshly uploaded item at the front — never twice (idempotent). */
export function prependMediaItem(items: MediaItem[], media: MediaItem): MediaItem[] {
  return items.some((m) => m.id === media.id) ? items : [media, ...items];
}

export function useMedia(filters: MediaQuery, opts: UseMediaOptions = {}) {
  const pageSize = opts.pageSize ?? filters.limit ?? 40;
  const endpoint = opts.endpoint ?? "/api/media";
  const enabled = opts.enabled ?? true;
  const [items, setItems] = useState<MediaItem[]>([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const inFlight = useRef(false);
  // Monotonic request id: results from an older request (superseded by a
  // filter change or a refresh) are discarded instead of rendered (Phase 14).
  const reqSeq = useRef(0);

  const filtersKey = useMemo(() => JSON.stringify(filters), [filters]);

  const loadPage = useCallback(
    async (p: number, replace: boolean) => {
      if (!enabled) return;
      // Append (infinite scroll) during a flight is dropped — the sentinel
      // refires. Replace loads (mount / filter change / refresh) always
      // proceed and supersede anything older via the request id.
      if (inFlight.current && !replace) return;
      const seq = ++reqSeq.current;
      inFlight.current = true;
      setLoading(true);
      try {
        const q = JSON.parse(filtersKey) as MediaQuery;
        const qs = new URLSearchParams({ page: String(p), limit: String(pageSize) });
        for (const [k, v] of Object.entries(q)) {
          if (v !== undefined && v !== null && v !== "") qs.set(k, String(v));
        }
        const res = await fetch(`${endpoint}?${qs.toString()}`);
        if (!res.ok) throw new Error(`Failed to load media (HTTP ${res.status})`);
        const data = (await res.json()) as MediaListResponse;
        if (seq !== reqSeq.current) return; // superseded — drop the payload
        setItems((prev) => mergeMediaItems(prev, data.items, replace));
        setTotal(data.total);
        setHasMore(data.hasMore);
        setPage(p);
        setError(null);
        setInitialLoading(false);
      } catch (err) {
        if (seq !== reqSeq.current) return;
        setError(err instanceof Error ? err.message : "Failed to load media");
        setInitialLoading(false);
      } finally {
        if (seq === reqSeq.current) {
          inFlight.current = false;
          setLoading(false);
        }
      }
    },
    [enabled, endpoint, filtersKey, pageSize],
  );

  useEffect(() => {
    // Async data fetching on mount/filter change; state updates happen after
    // the awaited fetch, not synchronously in the effect body.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadPage(1, true);
  }, [loadPage]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          void loadPage(page + 1, false);
        }
      },
      { rootMargin: "600px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [loadPage, page, hasMore]);

  const toggleFavorite = useCallback(async (mediaId: string) => {
    let previous = false;
    setItems((prev) =>
      prev.map((m) => {
        if (m.id === mediaId) {
          previous = m.isFavorite;
          return { ...m, isFavorite: !m.isFavorite };
        }
        return m;
      }),
    );
    try {
      const res = await fetch(`/api/media/${mediaId}/favorite`, { method: "POST" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const { media } = (await res.json()) as { media: MediaItem };
      setItems((prev) => prev.map((m) => (m.id === mediaId ? media : m)));
      return media;
    } catch {
      setItems((prev) =>
        prev.map((m) => (m.id === mediaId ? { ...m, isFavorite: previous } : m)),
      );
      return null;
    }
  }, []);

  const prepend = useCallback((media: MediaItem) => {
    setItems((prev) => prependMediaItem(prev, media));
    setTotal((t) => t + 1);
  }, []);

  const refresh = useCallback(() => {
    void loadPage(1, true);
  }, [loadPage]);

  const removeItem = useCallback((mediaId: string) => {
    setItems((prev) => prev.filter((m) => m.id !== mediaId));
    setTotal((t) => Math.max(0, t - 1));
  }, []);

  return {
    items,
    total,
    hasMore,
    loading,
    initialLoading,
    error,
    page,
    sentinelRef,
    toggleFavorite,
    prepend,
    refresh,
    removeItem,
  };
}