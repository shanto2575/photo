"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MediaItem, MediaListResponse, MediaQuery } from "@/types/media";

interface UseMediaOptions {
  /** default = filters.limit ?? 40 */
  pageSize?: number;
  enabled?: boolean;
}

export function useMedia(filters: MediaQuery, opts: UseMediaOptions = {}) {
  const pageSize = opts.pageSize ?? filters.limit ?? 40;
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

  const filtersKey = useMemo(() => JSON.stringify(filters), [filters]);

  const loadPage = useCallback(
    async (p: number, replace: boolean) => {
      if (inFlight.current || !enabled) return;
      inFlight.current = true;
      setLoading(true);
      try {
        const q = JSON.parse(filtersKey) as MediaQuery;
        const qs = new URLSearchParams({ page: String(p), limit: String(pageSize) });
        for (const [k, v] of Object.entries(q)) {
          if (v !== undefined && v !== null && v !== "") qs.set(k, String(v));
        }
        const res = await fetch(`/api/media?${qs.toString()}`);
        if (!res.ok) throw new Error(`Failed to load media (HTTP ${res.status})`);
        const data = (await res.json()) as MediaListResponse;
        setItems((prev) => (replace ? data.items : [...prev, ...data.items]));
        setTotal(data.total);
        setHasMore(data.hasMore);
        setPage(p);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load media");
      } finally {
        inFlight.current = false;
        setLoading(false);
        setInitialLoading(false);
      }
    },
    [enabled, filtersKey, pageSize],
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
    setItems((prev) =>
      prev.some((m) => m.id === media.id) ? prev : [media, ...prev],
    );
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