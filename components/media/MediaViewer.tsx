"use client";

import { useState } from "react";
import { Download, Heart, Info, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { config } from "@/lib/config";
import { ImageViewer } from "@/components/media/ImageViewer";
import { VideoPlayer } from "@/components/media/VideoPlayer";
import { MediaDetails } from "@/components/media/MediaDetails";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import type { MediaItem } from "@/types/media";

export function MediaViewer({
  viewer,
  onClose,
  onNext,
  onPrev,
  onToggleFavorite,
  onDeleted,
}: {
  viewer: { item: MediaItem; index: number; count: number } | null;
  onClose: () => void;
  onNext: () => void;
  onPrev: () => void;
  onToggleFavorite: (item: MediaItem) => void;
  onDeleted: (id: string) => void;
}) {
  const [showDetails, setShowDetails] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (!viewer) return null;
  const { item, index, count } = viewer;

  const onDelete = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/media/${item.id}`, { method: "DELETE" });
      if (res.ok) {
        setConfirmingDelete(false);
        onDeleted(item.id);
      } else {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        setConfirmingDelete(false);
        alert(body?.error ?? "Delete failed");
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={item.originalName}
      className="fixed inset-0 z-50 flex flex-col bg-black/95"
    >
      <div className="flex items-center justify-between gap-4 px-4 py-2 text-white">
        <p className="truncate text-sm font-medium">{item.originalName}</p>
        <div className="flex items-center gap-2">
          <span className="text-xs tabular-nums text-white/60">
            {index + 1} / {count}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-white hover:bg-white/10"
            onClick={onClose}
            aria-label="Close viewer"
            autoFocus
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="relative flex-1 overflow-hidden">
        {item.type === "image" ? (
          <ImageViewer item={item} />
        ) : (
          <VideoPlayer item={item} />
        )}
        {showDetails && (
          <div className="absolute right-3 top-3 max-h-[calc(100%-24px)] w-72 overflow-y-auto rounded-lg border bg-background/95 p-4 shadow-xl">
            <MediaDetails item={item} />
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 px-4 py-3 text-white">
        <Button
          variant="ghost"
          size="sm"
          className="text-white hover:bg-white/10"
          onClick={onPrev}
          disabled={count <= 1}
        >
          ← Prev
        </Button>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 text-white hover:bg-white/10"
            onClick={() => onToggleFavorite(item)}
            aria-label={item.isFavorite ? "Remove from favorites" : "Add to favorites"}
          >
            <Heart className={`h-4 w-4 ${item.isFavorite ? "fill-red-500 text-red-500" : ""}`} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 text-white hover:bg-white/10"
            asChild
            aria-label="Download original"
          >
            <a href={item.url} download={item.originalName} target="_blank" rel="noopener noreferrer">
              <Download className="h-4 w-4" />
            </a>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 text-white hover:bg-white/10"
            onClick={() => setShowDetails((v) => !v)}
            aria-label="Toggle details"
          >
            <Info className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 text-white hover:bg-white/10"
            onClick={() => setConfirmingDelete(true)}
            aria-label="Move to trash"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>

        <Button
          variant="ghost"
          size="sm"
          className="text-white hover:bg-white/10"
          onClick={onNext}
          disabled={count <= 1}
        >
          Next →
        </Button>
      </div>

      <ConfirmDialog
        open={confirmingDelete}
        title="Move to trash?"
        description={`"${item.originalName}" will be moved to trash. You can restore it within ${config.trashRetentionDays} days.`}
        confirmLabel={deleting ? "Moving…" : "Move to trash"}
        destructive
        onConfirm={() => void onDelete()}
        onCancel={() => setConfirmingDelete(false)}
      />
    </div>
  );
}