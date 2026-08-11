"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { UploadManager } from "@/components/media/UploadManager";
import { MediaGrid } from "@/components/media/MediaGrid";
import { MediaViewer } from "@/components/media/MediaViewer";
import { MediaSelectionToolbar } from "@/components/media/MediaSelectionToolbar";
import { useMedia } from "@/hooks/useMedia";
import { useMediaViewer } from "@/hooks/useMediaViewer";
import { useSelection } from "@/hooks/useSelection";
import type { MediaItem, MediaQuery, MediaSort } from "@/types/media";

const SORT_LABELS: { value: MediaSort; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name-asc", label: "Name A–Z" },
  { value: "name-desc", label: "Name Z–A" },
  { value: "size-desc", label: "Largest first" },
  { value: "size-asc", label: "Smallest first" },
];

export function GalleryPage({
  baseFilters = {},
  heading = "Media",
  pageSize,
  toolbar = true,
  emptyTitle = "No media yet",
  emptyDescription = "Upload your first memories.",
}: {
  baseFilters?: MediaQuery;
  heading?: string;
  pageSize?: number;
  toolbar?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<MediaSort>("newest");
  const selection = useSelection();

  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput.trim()), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const filters: MediaQuery = useMemo(
    () => ({ ...baseFilters, search: search || undefined, sort }),
    [baseFilters, search, sort],
  );
  const filtersKey = JSON.stringify(filters);

  const {
    items,
    total,
    hasMore,
    loading,
    initialLoading,
    sentinelRef,
    toggleFavorite,
    prepend,
    removeItem,
    refresh,
  } = useMedia(filters, { pageSize });

  const { viewer, openItem, close, next, prev, replaceItem } = useMediaViewer(items);

  const onViewerFavorite = useCallback(
    (item: MediaItem) => {
      void toggleFavorite(item.id).then((media) => {
        if (media) replaceItem(media);
      });
    },
    [toggleFavorite, replaceItem],
  );

  const onViewerDeleted = useCallback(
    (id: string) => {
      removeItem(id);
      selection.removeMany([id]);
      close();
    },
    [removeItem, selection, close],
  );

  const selectAll = useCallback(async () => {
    if (selection.count > 0) {
      selection.clear();
      return;
    }
    const q = JSON.parse(filtersKey) as MediaQuery;
    const qs = new URLSearchParams({ select: "ids" });
    for (const [k, v] of Object.entries(q)) {
      if (v !== undefined && v !== null && v !== "") qs.set(k, String(v));
    }
    const res = await fetch(`/api/media?${qs.toString()}`);
    if (!res.ok) {
      toast.error("Failed to load all items");
      return;
    }
    const data = (await res.json()) as { ids: string[] };
    selection.set(data.ids);
  }, [filtersKey, selection]);

  const downloadZip = useCallback(async () => {
    const res = await fetch("/api/media/bulk-download", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: [...selection.ids] }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      toast.error(body?.error ?? "Download failed");
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `media-${new Date().toISOString().slice(0, 10)}.zip`;
    a.click();
    URL.revokeObjectURL(url);
  }, [selection.ids]);

  const favoriteSelected = useCallback(async () => {
    const res = await fetch("/api/media/bulk-favorite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: [...selection.ids], favorite: true }),
    });
    if (!res.ok) {
      toast.error("Favorite update failed");
      return;
    }
    const { updated } = (await res.json()) as { updated: number };
    toast.success(`${updated} added to favorites`);
    selection.clear();
    refresh();
  }, [selection, refresh]);

  const deleteSelected = useCallback(async () => {
    const res = await fetch("/api/media/bulk-trash", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: [...selection.ids] }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      toast.error(body?.error ?? "Delete failed");
      return;
    }
    const { trashed } = (await res.json()) as { trashed: number };
    toast.success(`${trashed} moved to trash`);
    selection.clear();
    refresh();
  }, [selection, refresh]);

  const uploadRef = useRef<HTMLInputElement>(null);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{heading}</h1>
          {total > 0 && (
            <p className="text-sm text-muted-foreground">
              {total} item{total === 1 ? "" : "s"}
            </p>
          )}
        </div>

        {toolbar && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by name…"
                className="h-9 w-52 pl-8"
              />
            </div>
            <Select value={sort} onValueChange={(v) => setSort(v as MediaSort)}>
              <SelectTrigger className="h-9 w-44">
                <SelectValue placeholder="Sort" />
              </SelectTrigger>
              <SelectContent>
                {SORT_LABELS.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      <UploadManager onUploaded={prepend} inputRefOverride={uploadRef} />

      <MediaGrid
        items={items}
        total={total}
        loading={loading}
        initialLoading={initialLoading}
        hasMore={hasMore}
        sentinelRef={sentinelRef}
        selected={selection.ids}
        onToggleSelect={selection.toggle}
        onToggleFavorite={(item) => void toggleFavorite(item.id)}
        onOpen={openItem}
        emptyTitle={emptyTitle}
        emptyDescription={emptyDescription}
        emptyActionLabel="Upload media"
        emptyOnAction={() => uploadRef.current?.click()}
      />

      {selection.count > 0 && (
        <MediaSelectionToolbar
          count={selection.count}
          allSelected={total > 0 && selection.count >= total}
          canSelectAll={total > 0}
          onSelectAll={() => void selectAll()}
          onDownloadZip={downloadZip}
          onFavorite={favoriteSelected}
          onDelete={deleteSelected}
          onClear={selection.clear}
        />
      )}

      <MediaViewer
        viewer={viewer}
        onClose={close}
        onNext={next}
        onPrev={prev}
        onToggleFavorite={onViewerFavorite}
        onDeleted={onViewerDeleted}
      />
    </div>
  );
}