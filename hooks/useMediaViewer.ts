"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { MediaItem } from "@/types/media";

export interface MediaViewerState {
  index: number | null;
  items: MediaItem[];
}

export function useMediaViewer(items: MediaItem[]) {
  const [state, setState] = useState<MediaViewerState>({ index: null, items: [] });

  const open = useCallback((index: number) => {
    setState({ index, items: [] });
  }, []);

  const openItem = useCallback(
    (item: MediaItem) => {
      const index = items.findIndex((m) => m.id === item.id);
      if (index === -1) return;
      setState({ index, items });
    },
    [items],
  );

  const close = useCallback(() => setState({ index: null, items: [] }), []);

  const next = useCallback(() => {
    setState((s) => {
      if (s.index === null || s.items.length === 0) return s;
      return { ...s, index: (s.index + 1) % s.items.length };
    });
  }, []);

  const prev = useCallback(() => {
    setState((s) => {
      if (s.index === null || s.items.length === 0) return s;
      return { ...s, index: (s.index - 1 + s.items.length) % s.items.length };
    });
  }, []);

  const viewer = useMemo(() => {
    if (state.index === null || state.items.length === 0) return null;
    return { item: state.items[state.index], index: state.index, count: state.items.length };
  }, [state]);

  const replaceItem = useCallback((item: MediaItem) => {
    setState((s) => {
      if (s.index === null || s.items.length === 0) return s;
      const idx = s.items.findIndex((m) => m.id === item.id);
      if (idx === -1) return s;
      const nextItems = [...s.items];
      nextItems[idx] = item;
      return { ...s, items: nextItems };
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (state.index === null) return;
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state.index, close, next, prev]);

  return { viewer, open, openItem, close, next, prev, replaceItem };
}