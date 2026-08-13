"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { mergeMediaItems, prependMediaItem } from "@/hooks/useMedia";
import type { AlbumItem } from "@/types/album";
import type { MediaItem } from "@/types/media";

export function useAlbum(albumId: string, pageSize = 40) {
  const [album, setAlbum] = useState<AlbumItem | null>(null);
  const [items, setItems] = useState<MediaItem[]>([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const inFlight = useRef(false);
  // Same strategy as useMedia: replace loads always proceed and supersede
  // older requests; append (infinite scroll) is dropped while a flight is
  // active; superseded payloads are discarded. Keeps gallery state unique.
  const reqSeq = useRef(0);

  const loadPage = useCallback(
    async (p: number, replace: boolean) => {
      if (inFlight.current && !replace) return;
      const seq = ++reqSeq.current;
      inFlight.current = true;
      setLoading(true);
      try {
        const res = await fetch(`/api/albums/${albumId}?page=${p}&limit=${pageSize}`);
        if (!res.ok) throw new Error(`Failed to load album (HTTP ${res.status})`);
        const data = (await res.json()) as {
          album: AlbumItem;
          items: MediaItem[];
          total: number;
          hasMore: boolean;
        };
        if (seq !== reqSeq.current) return; // superseded — drop the payload
        setAlbum(data.album);
        setItems((prev) => mergeMediaItems(prev, data.items, replace));
        setTotal(data.total);
        setHasMore(data.hasMore);
        setPage(p);
        setError(null);
        setInitialLoading(false);
      } catch (err) {
        if (seq !== reqSeq.current) return;
        setError(err instanceof Error ? err.message : "Failed to load album");
        setInitialLoading(false);
      } finally {
        if (seq === reqSeq.current) {
          inFlight.current = false;
          setLoading(false);
        }
      }
    },
    [albumId, pageSize],
  );

  useEffect(() => {
    // Async data fetching on mount; state updates happen after the awaited
    // fetch, not synchronously in the effect body.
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

  const refresh = useCallback(() => {
    void loadPage(1, true);
  }, [loadPage]);

  const updateAlbum = useCallback((next: AlbumItem) => {
    setAlbum(next);
  }, []);

  const prepend = useCallback((media: MediaItem) => {
    setItems((prev) => prependMediaItem(prev, media));
    setTotal((t) => t + 1);
    setAlbum((prev) => (prev ? { ...prev, itemCount: prev.itemCount + 1 } : prev));
  }, []);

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

  const removeItem = useCallback((mediaId: string) => {
    setItems((prev) => prev.filter((m) => m.id !== mediaId));
    setTotal((t) => Math.max(0, t - 1));
  }, []);

  return {
    album,
    items,
    total,
    hasMore,
    loading,
    initialLoading,
    error,
    sentinelRef,
    refresh,
    updateAlbum,
    prepend,
    removeItem,
    toggleFavorite,
  };
}