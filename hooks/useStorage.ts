"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import type { StorageInfo } from "@/types/user";

/**
 * Fetches `GET /api/storage`. Refetches on navigation (catches post-upload
 * totals without cross-component events) and on window focus (catches
 * changes made in another tab).
 */
export function useStorage() {
  const [data, setData] = useState<StorageInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const pathname = usePathname();

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/storage");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setData((await res.json()) as StorageInfo);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load + refetch on navigation. State updates happen after the
  // awaited fetch, not synchronously in the effect body.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [refresh, pathname]);

  useEffect(() => {
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [refresh]);

  return { data, loading, refresh };
}