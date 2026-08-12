"use client";

import { Loader2, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MediaCard } from "@/components/media/MediaCard";
import { MediaSkeletonGrid } from "@/components/media/MediaSkeletonGrid";
import { EmptyState } from "@/components/media/EmptyState";
import type { MediaItem } from "@/types/media";

export function MediaGrid({
  items,
  total,
  loading,
  initialLoading,
  error,
  hasMore,
  sentinelRef,
  selected,
  onToggleSelect,
  onToggleFavorite,
  onOpen,
  onRetry,
  emptyTitle = "No media yet",
  emptyDescription,
  emptyActionLabel,
  emptyOnAction,
}: {
  items: MediaItem[];
  total: number;
  loading: boolean;
  initialLoading: boolean;
  error: string | null;
  hasMore: boolean;
  sentinelRef: React.RefObject<HTMLDivElement | null>;
  selected: Set<string>;
  onToggleSelect: (id: string) => void;
  onToggleFavorite: (item: MediaItem) => void;
  onOpen?: (item: MediaItem) => void;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActionLabel?: string;
  emptyOnAction?: () => void;
}) {
  if (initialLoading) {
    return <MediaSkeletonGrid />;
  }

  if (error && !items.length) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-6 py-16 text-center" role="alert">
        <TriangleAlert className="h-10 w-10 text-destructive/70" />
        <h3 className="text-lg font-semibold">Something went wrong</h3>
        <p className="max-w-sm text-sm text-muted-foreground">{error}</p>
        {onRetry && (
          <Button className="mt-3" variant="outline" onClick={onRetry}>
            Try again
          </Button>
        )}
      </div>
    );
  }

  if (!items.length) {
    if (loading) return <MediaSkeletonGrid />;
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        actionLabel={emptyActionLabel}
        onAction={emptyOnAction}
      />
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {items.map((item) => (
          <MediaCard
            key={item.id}
            item={item}
            selected={selected.has(item.id)}
            onSelect={onToggleSelect}
            onToggleFavorite={onToggleFavorite}
            onOpen={onOpen}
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
  );
}