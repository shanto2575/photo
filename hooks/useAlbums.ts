"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import type { AlbumItem } from "@/types/album";

export function useAlbums() {
  const [items, setItems] = useState<AlbumItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch("/api/albums");
        if (!res.ok) throw new Error(`Failed to load albums (HTTP ${res.status})`);
        const data = (await res.json()) as { items: AlbumItem[] };
        setItems(data.items);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load albums");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const create = useCallback(async (name: string, description: string): Promise<boolean> => {
    const res = await fetch("/api/albums", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, description }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      toast.error(body?.error ?? "Failed to create album");
      return false;
    }
    const { album } = (await res.json()) as { album: AlbumItem };
    setItems((prev) => [album, ...prev]);
    toast.success(`Album "${album.name}" created`);
    return true;
  }, []);

  const rename = useCallback(async (id: string, name: string, description: string) => {
    const res = await fetch(`/api/albums/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, description }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      toast.error(body?.error ?? "Failed to update album");
      return false;
    }
    const { album } = (await res.json()) as { album: AlbumItem };
    setItems((prev) => prev.map((a) => (a.id === id ? album : a)));
    toast.success("Album updated");
    return true;
  }, []);

  const remove = useCallback(async (id: string) => {
    const res = await fetch(`/api/albums/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      toast.error(body?.error ?? "Failed to delete album");
      return false;
    }
    setItems((prev) => prev.filter((a) => a.id !== id));
    toast.success("Album deleted");
    return true;
  }, []);

  return { items, loading, error, create, rename, remove };
}
