"use client";

import { useState } from "react";
import { toast } from "sonner";
import { RotateCcw, Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/media/EmptyState";
import { MediaSkeletonGrid } from "@/components/media/MediaSkeletonGrid";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { useMedia } from "@/hooks/useMedia";
import { formatBytes } from "@/lib/config";
import type { MediaItem } from "@/types/media";

function formatDeletedAt(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function TrashCard({
  item,
  busy,
  onRestore,
  onDelete,
}: {
  item: MediaItem;
  busy: boolean;
  onRestore: (item: MediaItem) => void;
  onDelete: (item: MediaItem) => void;
}) {
  return (
    <div className="group relative aspect-square overflow-hidden rounded-lg border bg-muted">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={item.thumbnailUrl}
        alt={item.originalName}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover opacity-70 transition-opacity group-hover:opacity-50"
      />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-2 pb-1.5 pt-6">
        <p className="truncate text-xs font-medium text-white">{item.originalName}</p>
        <p className="text-[10px] text-white/70">
          {item.format.toUpperCase()} · {formatBytes(item.size)} · deleted{" "}
          {formatDeletedAt(item.deletedAt)}
        </p>
      </div>
      <div className="absolute right-1.5 top-1.5 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 focus-within:opacity-100">
        <Button
          type="button"
          size="icon"
          variant="secondary"
          className="h-8 w-8"
          disabled={busy}
          aria-label={`Restore ${item.originalName}`}
          onClick={() => onRestore(item)}
        >
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RotateCcw className="h-4 w-4" />
          )}
        </Button>
        <Button
          type="button"
          size="icon"
          variant="destructive"
          className="h-8 w-8"
          disabled={busy}
          aria-label={`Delete permanently ${item.originalName}`}
          onClick={() => onDelete(item)}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

export default function TrashPage() {
  const { items, total, loading, initialLoading, hasMore, sentinelRef, removeItem, refresh } =
    useMedia({}, { endpoint: "/api/trash", pageSize: 40 });

  const [busyId, setBusyId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<MediaItem | null>(null);
  const [confirmEmpty, setConfirmEmpty] = useState(false);
  const [emptying, setEmptying] = useState(false);

  const restore = async (item: MediaItem) => {
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/trash/${item.id}/restore`, { method: "POST" });
      if (!res.ok) throw new Error("Restore failed");
      removeItem(item.id);
      toast.success(`"${item.originalName}" restored`);
    } catch {
      toast.error(`Failed to restore "${item.originalName}"`);
    } finally {
      setBusyId(null);
    }
  };

  const deletePermanent = async (item: MediaItem) => {
    setPendingDelete(null);
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/trash/${item.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      removeItem(item.id);
      toast.success("Deleted permanently");
    } catch {
      toast.error("Failed to delete permanently");
    } finally {
      setBusyId(null);
    }
  };

  const emptyTrash = async () => {
    setConfirmEmpty(false);
    setEmptying(true);
    try {
      const res = await fetch("/api/trash/empty", { method: "POST" });
      if (!res.ok) throw new Error("Empty failed");
      const { deleted } = (await res.json()) as { deleted: number };
      refresh();
      toast.success(`Trash emptied (${deleted} item${deleted === 1 ? "" : "s"})`);
    } catch {
      toast.error("Failed to empty trash");
    } finally {
      setEmptying(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Trash</h1>
          {total > 0 && (
            <p className="text-sm text-muted-foreground">
              {total} item{total === 1 ? "" : "s"} · restored automatically after 30 days
            </p>
          )}
        </div>
        {total > 0 && (
          <Button
            variant="destructive"
            disabled={emptying}
            onClick={() => setConfirmEmpty(true)}
          >
            {emptying && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Empty Trash
          </Button>
        )}
      </div>

      {initialLoading ? (
        <MediaSkeletonGrid />
      ) : items.length === 0 ? (
        <EmptyState title="Trash is empty" description="Deleted media will appear here." />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {items.map((item) => (
              <TrashCard
                key={item.id}
                item={item}
                busy={busyId === item.id}
                onRestore={restore}
                onDelete={setPendingDelete}
              />
            ))}
          </div>

          {hasMore && (
            <div ref={sentinelRef} className="flex items-center justify-center py-8">
              {loading && <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />}
            </div>
          )}

          {total > 0 && !hasMore && (
            <p className="py-6 text-center text-xs text-muted-foreground">
              {total} item{total === 1 ? "" : "s"} — end of list
            </p>
          )}
        </>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete permanently?"
        description={`"${pendingDelete?.originalName ?? ""}" will be removed from Cloudinary and cannot be undone.`}
        confirmLabel="Delete Permanently"
        destructive
        onConfirm={() => {
          if (pendingDelete) void deletePermanent(pendingDelete);
        }}
        onCancel={() => setPendingDelete(null)}
      />

      <ConfirmDialog
        open={confirmEmpty}
        title="Empty trash?"
        description={`${total} item${total === 1 ? "" : "s"} will be permanently deleted. This action cannot be undone.`}
        confirmLabel="Empty Trash"
        destructive
        onConfirm={() => void emptyTrash()}
        onCancel={() => setConfirmEmpty(false)}
      />
    </div>
  );
}