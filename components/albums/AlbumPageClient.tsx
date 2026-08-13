"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Download, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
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
      // Direct individual downloads, one at a time — never a ZIP.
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
      toast.success("Album deleted — media kept");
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
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <Link
              href="/albums"
              className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" />
              Albums
            </Link>
            <h1 className="text-2xl font-semibold tracking-tight">{album?.name ?? "Album"}</h1>
            {album?.description && (
              <p className="text-sm text-muted-foreground">{album.description}</p>
            )}
            {album && (
              <p className="text-sm text-muted-foreground">
                {album.itemCount} item{album.itemCount === 1 ? "" : "s"}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={() => uploadRef.current?.click()}>
              <Plus className="mr-1.5 h-4 w-4" />
              Add media
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void downloadAlbum()}
              disabled={busyAction !== null || total === 0}
            >
              {busyAction === "download" ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              ) : (
                <Download className="mr-1.5 h-4 w-4" />
              )}
              Download album
            </Button>
            <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
              <Pencil className="mr-1.5 h-4 w-4" />
              Rename
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="text-destructive hover:bg-destructive/10"
              onClick={() => setConfirmingDelete(true)}
            >
              <Trash2 className="mr-1.5 h-4 w-4" />
              Delete album
            </Button>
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
