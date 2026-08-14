"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Download, Loader2, Pencil, Plus, Trash2, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { UploadManager } from "@/components/media/UploadManager";
import { MediaGrid } from "@/components/media/MediaGrid";
import { MediaViewer } from "@/components/media/MediaViewer";
import { MediaSelectionToolbar } from "@/components/media/MediaSelectionToolbar";
import { EditAlbumDialog } from "@/components/albums/EditAlbumDialog";
import { useAlbum } from "@/hooks/useAlbum";
import { useMediaViewer } from "@/hooks/useMediaViewer";
import { useSelection } from "@/hooks/useSelection";
import { useSequentialDownload } from "@/hooks/useSequentialDownload";
import type { AlbumItem } from "@/types/album";
import type { MediaItem } from "@/types/media";

export function AlbumPageClient({ albumId }: { albumId: string }) {
  const router = useRouter();
  const {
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
  } = useAlbum(albumId);

  const selection = useSelection();
  const { viewer, openItem, close, next, prev, replaceItem } = useMediaViewer(items);

  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busyAction, setBusyAction] = useState<"download" | "delete" | "remove" | null>(null);
  const uploadRef = useRef<HTMLInputElement>(null);
  const { download: downloadQueue, progress: downloadProgress } = useSequentialDownload();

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

  const downloadAlbum = useCallback(async () => {
    setBusyAction("download");
    try {
      await downloadQueue(items.map((item) => ({ id: item.id, name: item.originalName })));
    } finally {
      setBusyAction(null);
    }
  }, [downloadQueue, items]);

  const downloadSelection = useCallback(async () => {
    const targets = [...selection.ids].map((id, i) => ({
      id,
      name: items.find((item) => item.id === id)?.originalName ?? `photo-${i + 1}`,
    }));
    await downloadQueue(targets);
  }, [downloadQueue, selection.ids, items]);

  const renameAlbum = useCallback(
    async (id: string, name: string, description: string) => {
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
      const data = (await res.json()) as { album: AlbumItem };
      updateAlbum(data.album);
      toast.success("Album updated");
      return true;
    },
    [updateAlbum],
  );

  const deleteAlbum = useCallback(async () => {
    setBusyAction("delete");
    try {
      const res = await fetch(`/api/albums/${albumId}`, { method: "DELETE" });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        toast.error(body?.error ?? "Failed to delete album");
        return;
      }
      toast.success("Album deleted — Successfully");
      router.push("/albums");
    } finally {
      setBusyAction(null);
    }
  }, [albumId, router]);

  const removeFromAlbum = useCallback(async () => {
    const ids = [...selection.ids];
    if (ids.length === 0) return;
    setBusyAction("remove");
    try {
      let removed = 0;
      for (const id of ids) {
        const res = await fetch(`/api/albums/${albumId}/media/${id}`, { method: "DELETE" });
        if (res.ok) {
          removed += 1;
          removeItem(id);
        }
      }
      selection.clear();
      toast.success(`${removed} item${removed === 1 ? "" : "s"} removed from album`);
    } finally {
      setBusyAction(null);
    }
  }, [selection, albumId, removeItem]);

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

  const trashSelected = useCallback(async () => {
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

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      {/* Modern Stylish Header Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-border/50 bg-gradient-to-br from-card/90 via-card/50 to-primary/5 p-6 md:p-8 backdrop-blur-xl shadow-sm transition-all">
        <div className="absolute -right-12 -top-12 size-48 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col gap-5">
          <Link
            href="/albums"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer transition-colors w-fit group"
          >
            <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-1" />
            <span>Back to Albums</span>
          </Link>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-start gap-4 min-w-0">
              <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary shadow-inner border border-primary/20">
                <Layers className="size-7" />
              </div>
              <div className="flex flex-col gap-1.5 min-w-0">
                <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight truncate text-foreground">
                  {album?.name ?? "Album"}
                </h1>
                {album?.description && (
                  <p className="text-sm text-muted-foreground/90 max-w-xl line-clamp-2">
                    {album.description}
                  </p>
                )}
                {album && (
                  <div className="flex items-center gap-2 pt-1">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary/80 px-3 py-1 text-xs font-medium text-secondary-foreground shadow-xs border border-border/40">
                      <span className="size-1.5 rounded-full bg-primary animate-pulse" />
                      {album.itemCount} item{album.itemCount === 1 ? "" : "s"}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button 
                onClick={() => uploadRef.current?.click()} 
                className="cursor-pointer h-11 px-5 rounded-2xl shadow-sm font-semibold transition-all hover:scale-[1.02] active:scale-[0.98] bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-2"
              >
                <Plus className="size-4" />
                Add media
              </Button>
              <Button
                variant="outline"
                onClick={() => void downloadAlbum()}
                disabled={busyAction !== null || total === 0}
                className="cursor-pointer h-11 px-5 rounded-2xl shadow-sm font-semibold transition-all hover:scale-[1.02] active:scale-[0.98] border-border/60 bg-background/50 hover:bg-secondary/60 flex items-center gap-2"
              >
                {busyAction === "download" ? (
                  <Loader2 className="size-4 animate-spin text-muted-foreground" />
                ) : (
                  <Download className="size-4 text-muted-foreground" />
                )}
                Download album
              </Button>
              <Button 
                variant="outline" 
                onClick={() => setEditing(true)} 
                className="cursor-pointer h-11 px-5 rounded-2xl shadow-sm font-semibold transition-all hover:scale-[1.02] active:scale-[0.98] border-border/60 bg-background/50 hover:bg-secondary/60 flex items-center gap-2"
              >
                <Pencil className="size-4 text-muted-foreground" />
                Rename
              </Button>
              <Button
                variant="outline"
                className="cursor-pointer h-11 px-5 rounded-2xl shadow-sm font-semibold transition-all hover:scale-[1.02] active:scale-[0.98] border-destructive/30 text-destructive bg-destructive/5 hover:bg-destructive/10 hover:text-destructive flex items-center gap-2"
                onClick={() => setConfirmingDelete(true)}
              >
                <Trash2 className="size-4" />
                Delete album
              </Button>
            </div>
          </div>
        </div>
      </div>

      <UploadManager onUploaded={prepend} inputRefOverride={uploadRef} albumId={albumId} />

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
        error={error}
        onRetry={refresh}
        emptyTitle="This album is empty"
        emptyDescription="Add media from the gallery or use the Add media button."
        emptyActionLabel="Add media"
        emptyOnAction={() => uploadRef.current?.click()}
      />

      {selection.count > 0 && (
        <MediaSelectionToolbar
          count={selection.count}
          allSelected={total > 0 && selection.count >= total}
          canSelectAll={total > 0}
          onSelectAll={() => {
            if (selection.count > 0) selection.clear();
            else selection.set(items.map((i) => i.id));
          }}
          onDownload={downloadSelection}
          downloadProgress={downloadProgress}
          onFavorite={favoriteSelected}
          onDelete={trashSelected}
          onClear={selection.clear}
          onRemoveFromAlbum={removeFromAlbum}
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

      <EditAlbumDialog
        open={editing}
        onOpenChange={setEditing}
        albumId={albumId}
        initialName={album?.name ?? ""}
        initialDescription={album?.description ?? ""}
        onRename={renameAlbum}
      />

      <ConfirmDialog
        open={confirmingDelete}
        title="Delete this album?"
        description="The album will be deleted but the media inside it is kept."
        confirmLabel={busyAction === "delete" ? "Deleting…" : "Delete album"}
        destructive
        onConfirm={() => {
          setConfirmingDelete(false);
          void deleteAlbum();
        }}
        onCancel={() => setConfirmingDelete(false)}
      />
    </div>
  );
}