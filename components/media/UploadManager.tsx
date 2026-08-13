"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  CheckCircle2,
  FileImage,
  FileVideo,
  Loader2,
  RotateCcw,
  UploadCloud,
  X,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { formatBytes } from "@/lib/config";
import { useUpload, type UploadItem } from "@/hooks/useUpload";
import type { MediaItem } from "@/types/media";

export function UploadManager({
  onUploaded,
  className,
  inputRefOverride,
  albumId,
}: {
  onUploaded?: (media: MediaItem) => void;
  className?: string;
  inputRefOverride?: React.RefObject<HTMLInputElement | null>;
  /** When set, media uploaded through this manager is attached to the album. */
  albumId?: string;
}) {
  const { stats, addFiles, retryItem, retryAll, removeItem, clearCompleted } = useUpload(
    onUploaded,
    albumId,
  );
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  // The effective input is either the caller-provided ref (empty-state "Upload
  // media" button on gallery/album pages) or the internal one — the dropzone
  // must always target whichever ref is actually attached to the <input>.
  const effectiveInputRef = inputRefOverride ?? inputRef;
  const lastTally = useRef({ completed: 0, failed: 0 });
  const notified = useRef(false);

  useEffect(() => {
    if (stats.batchBusy || stats.completed > 0 || stats.failed > 0) {
      if (notified.current) return;
      notified.current = true;
      const done = stats.completed - lastTally.current.completed;
      const failed = stats.failed - lastTally.current.failed;
      lastTally.current = { completed: stats.completed, failed: stats.failed };
      if (done > 0) toast.success(`${done} uploaded`);
      if (failed > 0) toast.error(`${failed} failed`);
    } else if (!stats.batchBusy && !stats.uploading) {
      notified.current = false;
      lastTally.current = { completed: stats.completed, failed: stats.failed };
    }
  }, [stats.batchBusy, stats.completed, stats.failed, stats.uploading]);

  const onFiles = (files: FileList | null) => {
    if (files?.length) addFiles(Array.from(files));
  };

  return (
    <div className={className}>
      <input
        ref={effectiveInputRef}
        type="file"
        multiple
        className="sr-only"
        accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/quicktime,video/webm"
        onChange={(e) => {
          onFiles(e.target.files);
          e.target.value = "";
        }}
      />

      <button
        type="button"
        onClick={() => effectiveInputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          onFiles(e.dataTransfer.files);
        }}
        className={`flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
          dragging
            ? "border-primary bg-primary/5"
            : "border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/30"
        }`}
      >
        <UploadCloud className="h-10 w-10 text-muted-foreground" />
        <span className="text-sm font-medium">
          Drag &amp; drop files here, or <span className="text-primary">browse</span>
        </span>
        <span className="text-xs text-muted-foreground">
          Images up to 20 MB · Videos up to 500 MB · {stats.items.length ? `${stats.items.length} in queue` : "JPG, PNG, WebP, GIF, MP4, MOV, WebM"}
        </span>
      </button>

      {stats.batchBusy && (
        <div className="mt-4 space-y-1">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>
              Uploading… {formatBytes(stats.doneBytes)} of {formatBytes(stats.totalBytes)}
            </span>
            <span className="tabular-nums">{stats.overall}%</span>
          </div>
          <Progress value={stats.overall} />
        </div>
      )}

      {stats.items.length > 0 && (
        <ul className="mt-4 space-y-2">
          {stats.items.map((item) => (
            <UploadRow
              key={item.id}
              item={item}
              onRemove={() => removeItem(item.id)}
              onRetry={() => retryItem(item.id)}
            />
          ))}
        </ul>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {stats.hasCompleted && (
          <Button variant="outline" size="sm" onClick={clearCompleted}>
            Clear completed
          </Button>
        )}
        {stats.hasFailed && (
          <Button variant="outline" size="sm" onClick={retryAll}>
            <RotateCcw className="mr-1 h-3.5 w-3.5" />
            Retry failed
          </Button>
        )}
      </div>
    </div>
  );
}

function UploadRow({
  item,
  onRemove,
  onRetry,
}: {
  item: UploadItem;
  onRemove: () => void;
  onRetry: () => void;
}) {
  const Icon = item.file.type.startsWith("video") ? FileVideo : FileImage;
  return (
    <li className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2">
      <Icon className="h-5 w-5 shrink-0 text-muted-foreground" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{item.file.name}</p>
        <p className="text-xs text-muted-foreground">{formatBytes(item.file.size)}</p>
        {item.status === "uploading" && (
          <Progress value={item.progress} className="mt-1 h-1.5" />
        )}
        {item.status === "failed" && item.error && (
          <p className="mt-0.5 text-xs text-destructive">{item.error}</p>
        )}
      </div>
      <span className="shrink-0">
        {item.status === "queued" && (
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        )}
        {item.status === "uploading" && (
          <span className="tabular-nums text-xs text-muted-foreground">{item.progress}%</span>
        )}
        {item.status === "completed" && (
          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
        )}
        {item.status === "failed" && (
          <XCircle className="h-4 w-4 text-destructive" />
        )}
        {item.status === "cancelled" && (
          <X className="h-4 w-4 text-muted-foreground" />
        )}
      </span>
      <div className="flex shrink-0 gap-1">
        {item.status === "failed" && (
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onRetry} aria-label="Retry">
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
        )}
        {item.status !== "completed" && (
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground"
            onClick={onRemove}
            aria-label="Remove"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
    </li>
  );
}