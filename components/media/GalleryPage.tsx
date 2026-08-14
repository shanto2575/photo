"use client";

import { Suspense, useCallback, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { LayoutGrid, Sparkles } from "lucide-react";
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
import { MediaFilters } from "@/components/common/MediaFilters";
import { AddToAlbumDialog } from "@/components/albums/AddToAlbumDialog";
import { useMedia } from "@/hooks/useMedia";
import { useMediaViewer } from "@/hooks/useMediaViewer";
import { useSelection } from "@/hooks/useSelection";
import { useSequentialDownload } from "@/hooks/useSequentialDownload";
import type { MediaItem, MediaQuery, MediaSort } from "@/types/media";

const SORT_LABELS: { value: MediaSort; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name-asc", label: "Name A–Z" },
  { value: "name-desc", label: "Name Z–A" },
  { value: "size-desc", label: "Largest first" },
  { value: "size-asc", label: "Smallest first" },
];

function GalleryPageInner({
  baseFilters = {},
  heading = "Media",
  pageSize,
  toolbar = true,
  emptyTitle = "No media yet",
  emptyDescription = "Upload your first memories.",
  endpoint,
}: {
  baseFilters?: MediaQuery;
  heading?: string;
  pageSize?: number;
  toolbar?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  endpoint?: string;
}) {
  // Global search lives in the navbar and is URL-driven (?search=).
  const searchParams = useSearchParams();
  const search = searchParams.get("search") ?? "";

  const [sort, setSort] = useState<MediaSort>("newest");
  const [filters, setFilters] = useState<Partial<MediaQuery>>({});
  const selection = useSelection();

  const query: MediaQuery = useMemo(
    () => ({
      ...baseFilters,
      ...filters,
      search: search || undefined,
      sort,
    }),
    [baseFilters, filters, search, sort],
  );
  const queryKey = JSON.stringify(query);

  const {
    items,
    total,
    hasMore,
    loading,
    initialLoading,
    error,
    sentinelRef,
    toggleFavorite,
    prepend,
    removeItem,
    refresh,
  } = useMedia(query, { pageSize, endpoint });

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

  // Stable per-card callbacks: MediaCard is memoized (Phase 14).
  const onToggleCardFavorite = useCallback(
    (item: MediaItem) => void toggleFavorite(item.id),
    [toggleFavorite],
  );

  const selectAll = useCallback(async () => {
    if (selection.count > 0) {
      selection.clear();
      return;
    }
    const q = JSON.parse(queryKey) as MediaQuery;
    const qs = new URLSearchParams({ select: "ids" });
    for (const [k, v] of Object.entries(q)) {
      if (v !== undefined && v !== null && v !== "") qs.set(k, String(v));
    }
    const res = await fetch(`${endpoint ?? "/api/media"}?${qs.toString()}`);
    if (!res.ok) {
      toast.error("Failed to load all items");
      return;
    }
    const data = (await res.json()) as { ids: string[] };
    selection.set(data.ids);
  }, [queryKey, selection, endpoint]);

  const { download: downloadSelected, progress: downloadProgress } = useSequentialDownload();

  // Selection only stores ids; resolve display names from the loaded page.
  const nameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of items) map.set(item.id, item.originalName);
    return map;
  }, [items]);

  const downloadSelection = useCallback(async () => {
    const targets = [...selection.ids].map((id, i) => ({
      id,
      name: nameById.get(id) ?? `photo-${i + 1}`,
    }));
    await downloadSelected(targets);
  }, [selection.ids, nameById, downloadSelected]);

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
  const [addToAlbumOpen, setAddToAlbumOpen] = useState(false);

  // Show the type tabs only where the page doesn't already fixate the media type.
  const showTypeTabs = !baseFilters.type && !baseFilters.favorite;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      {/* Modern Stylish Header Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-border/50 bg-gradient-to-br from-card/90 via-card/50 to-primary/5 p-6 md:p-8 backdrop-blur-xl shadow-sm transition-all">
        <div className="absolute -right-12 -top-12 size-48 rounded-full bg-primary/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4 min-w-0">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary shadow-inner border border-primary/20">
              <LayoutGrid className="size-7" />
            </div>
            <div className="flex flex-col gap-1 min-w-0">
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight truncate text-foreground">
                {heading}
              </h1>
              {total > 0 && (
                <div className="flex items-center gap-2 pt-0.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary/80 px-3 py-1 text-xs font-medium text-secondary-foreground shadow-xs border border-border/40">
                    <span className="size-1.5 rounded-full bg-primary animate-pulse" />
                    {total} item{total === 1 ? "" : "s"}
                  </span>
                </div>
              )}
            </div>
          </div>

          {toolbar && (
            <div className="flex flex-wrap items-center gap-3">
              <Select value={sort} onValueChange={(v) => setSort(v as MediaSort)}>
                <SelectTrigger className="h-11 w-48 rounded-2xl bg-background/50 border-border/60 font-medium text-sm shadow-sm transition-all hover:bg-secondary/40">
                  <SelectValue placeholder="Sort" />
                </SelectTrigger>
                <SelectContent className="rounded-2xl border-border/60 shadow-xl">
                  {SORT_LABELS.map((s) => (
                    <SelectItem key={s.value} value={s.value} className="rounded-xl font-medium cursor-pointer">
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
      </div>

      {toolbar && (
        <div className="rounded-2xl border border-border/40 bg-card/40 p-2 backdrop-blur-xl shadow-xs">
          <MediaFilters value={query} onChange={setFilters} showTypeTabs={showTypeTabs} />
        </div>
      )}

      <UploadManager onUploaded={prepend} inputRefOverride={uploadRef} />

      <MediaGrid
        items={items}
        total={total}
        loading={loading}
        initialLoading={initialLoading}
        error={error}
        hasMore={hasMore}
        sentinelRef={sentinelRef}
        selected={selection.ids}
        onToggleSelect={selection.toggle}
        onToggleFavorite={onToggleCardFavorite}
        onOpen={openItem}
        onRetry={refresh}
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
          onDownload={downloadSelection}
          downloadProgress={downloadProgress}
          onFavorite={favoriteSelected}
          onDelete={deleteSelected}
          onClear={selection.clear}
          onAddToAlbum={() => setAddToAlbumOpen(true)}
        />
      )}

      <AddToAlbumDialog
        open={addToAlbumOpen}
        onOpenChange={setAddToAlbumOpen}
        mediaIds={[...selection.ids]}
      />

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

export function GalleryPage(props: {
  baseFilters?: MediaQuery;
  heading?: string;
  pageSize?: number;
  toolbar?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  endpoint?: string;
}) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl" />}>
      <GalleryPageInner {...props} />
    </Suspense>
  );
}