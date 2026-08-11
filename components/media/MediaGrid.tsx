"use client";

import { Loader2 } from "lucide-react";
import { MediaCard } from "@/components/media/MediaCard";
import { MediaSkeletonGrid } from "@/components/media/MediaSkeletonGrid";
import { EmptyState } from "@/components/media/EmptyState";
import type { MediaItem } from "@/types/media";

export function MediaGrid({
  items,
  total,
  loading,
  initialLoading,
  hasMore,
  sentinelRef,
  selected,
  onToggleSelect,
  onToggleFavorite,
  onOpen,
  emptyTitle = "No media yet",
  emptyDescription,
  emptyActionLabel,
  emptyOnAction,
}: {
  items: MediaItem[];
  total: number;
  loading: boolean;
  initialLoading: boolean;
  hasMore: boolean;
  sentinelRef: React.RefObject<HTMLDivElement | null>;
  selected: Set<string>;
  onToggleSelect: (id: string) => void;
  onToggleFavorite: (item: MediaItem) => void;
  onOpen?: (item: MediaItem) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActionLabel?: string;
  emptyOnAction?: () => void;
}) {
  if (initialLoading) {
    return <MediaSkeletonGrid />;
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