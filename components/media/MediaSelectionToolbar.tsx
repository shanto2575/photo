"use client";

import { useState } from "react";
import { Download, FolderMinus, FolderPlus, Heart, Loader2, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import type { DownloadProgress } from "@/hooks/useSequentialDownload";

export function MediaSelectionToolbar({
  count,
  onSelectAll,
  onDownload,
  onFavorite,
  onDelete,
  onClear,
  allSelected,
  canSelectAll,
  onAddToAlbum,
  onRemoveFromAlbum,
  downloadProgress,
}: {
  count: number;
  onSelectAll: () => void;
  onDownload: () => Promise<void>;
  onFavorite: () => Promise<void>;
  onDelete: () => Promise<void>;
  onClear: () => void;
  allSelected: boolean;
  canSelectAll: boolean;
  /** Opens the add-to-album dialog; hides the button when undefined. */
  onAddToAlbum?: () => void;
  /** Album page only: removes selection from the current album. */
  onRemoveFromAlbum?: () => void;
  /** Live multi-download status (sequential, per-file); null while idle. */
  downloadProgress?: DownloadProgress | null;
}) {
  const [busy, setBusy] = useState<"download" | "favorite" | "delete" | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const run = async (kind: "download" | "favorite" | "delete", fn: () => void | Promise<void>) => {
    setBusy(kind);
    try {
      await fn();
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="fixed bottom-6 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-full border bg-background/95 px-3 py-2 shadow-lg backdrop-blur">
      <span className="px-2 text-sm font-medium">
        {count} selected
        {allSelected && " · all"}
      </span>

      <Button
        variant="ghost"
        size="sm"
        onClick={onSelectAll}
        disabled={!canSelectAll}
        className="h-8"
      >
        {allSelected ? "Deselect all" : "Select all"}
      </Button>

      {onAddToAlbum && (
        <Button
          variant="ghost"
          size="sm"
          className="h-8"
          disabled={busy !== null}
          onClick={onAddToAlbum}
        >
          <FolderPlus className="mr-1 h-4 w-4" />
          Album
        </Button>
      )}

      {onRemoveFromAlbum && (
        <Button
          variant="ghost"
          size="sm"
          className="h-8"
          disabled={busy !== null}
          onClick={() => void run("delete", onRemoveFromAlbum)}
        >
          {busy === "delete" ? (
            <Loader2 className="mr-1 h-4 w-4 animate-spin" />
          ) : (
            <FolderMinus className="mr-1 h-4 w-4" />
          )}
          Remove
        </Button>
      )}

      <Button
        variant="ghost"
        size="sm"
        className="h-8"
        disabled={busy !== null}
        onClick={() => void run("download", onDownload)}
      >
        {busy === "download" ? (
          <Loader2 className="mr-1 h-4 w-4 animate-spin" />
        ) : (
          <Download className="mr-1 h-4 w-4" />
        )}
        {busy === "download" && downloadProgress && downloadProgress.total > 1
          ? `Downloading ${downloadProgress.done + 1}/${downloadProgress.total}`
          : "Download"}
      </Button>

      <Button
        variant="ghost"
        size="sm"
        className="h-8"
        disabled={busy !== null}
        onClick={() => void run("favorite", onFavorite)}
      >
        {busy === "favorite" ? (
          <Loader2 className="mr-1 h-4 w-4 animate-spin" />
        ) : (
          <Heart className="mr-1 h-4 w-4" />
        )}
        Favorite
      </Button>

      <Button
        variant="ghost"
        size="sm"
        className="h-8 text-destructive hover:bg-destructive/10"
        disabled={busy !== null}
        onClick={() => setConfirmingDelete(true)}
      >
        <Trash2 className="mr-1 h-4 w-4" />
        Delete
      </Button>

      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onClear} aria-label="Clear selection">
        <X className="h-4 w-4" />
      </Button>

      <ConfirmDialog
        open={confirmingDelete}
        title={`Move ${count} item${count === 1 ? "" : "s"} to trash?`}
        description="They will be restorable from the Trash page for 30 days."
        confirmLabel={busy === "delete" ? "Moving…" : "Move to trash"}
        destructive
        onConfirm={() => {
          setConfirmingDelete(false);
          void run("delete", onDelete);
        }}
        onCancel={() => setConfirmingDelete(false)}
      />
    </div>
  );
}