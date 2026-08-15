"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MediaCard } from "@/components/media/MediaCard";
import { MediaSkeletonGrid } from "@/components/media/MediaSkeletonGrid";
import { EmptyState } from "@/components/media/EmptyState";
import type { MediaItem } from "@/types/media";

/** Pointer travel (px) before a press becomes a drag selection. */
const DRAG_THRESHOLD_PX = 5;

interface DragState {
  active: boolean;
  startX: number;
  startY: number;
  anchorId: string | null;
  /** ids already selected during this drag (pre-selected at press + entered). */
  added: Set<string>;
}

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
  const dragRef = useRef<DragState | null>(null);
  /** True for the click that ends a real drag; that click must not open/favorite. */
  const suppressClick = useRef(false);
  const [dragSelecting, setDragSelecting] = useState(false);
  const selectedRef = useRef(selected);
  const onToggleSelectRef = useRef(onToggleSelect);

  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  useEffect(() => {
    onToggleSelectRef.current = onToggleSelect;
  }, [onToggleSelect]);

  const endDrag = useCallback((suppress: boolean) => {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d?.active) return;
    setDragSelecting(false);
    if (suppress) {
      suppressClick.current = true;
      window.setTimeout(() => {
        suppressClick.current = false;
      }, 0);
    }
  }, []);

  useEffect(() => {
    if (!dragSelecting) return;
    const end = () => endDrag(true);
    const cancel = () => endDrag(false);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", cancel);
    return () => {
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", cancel);
    };
  }, [dragSelecting, endDrag]);

  const onGridPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || e.pointerType !== "mouse") return;
    const target = e.target as Element;
    // Ignore presses on interactive controls inside cards (checkbox, favorite,
    // links, …) — clicking those must keep its own behavior.
    if (target.closest("button, a, input, select, textarea")) return;
    const card = target.closest("[data-media-id]");
    if (!card) return;
    dragRef.current = {
      active: false,
      startX: e.clientX,
      startY: e.clientY,
      anchorId: card.getAttribute("data-media-id"),
      added: new Set(selectedRef.current),
    };
  }, []);

  const onGridPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.active) return;
    if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < DRAG_THRESHOLD_PX) return;
    // Threshold crossed: a simple press became a drag. Select the anchor card.
    d.active = true;
    if (d.anchorId && !d.added.has(d.anchorId)) {
      d.added.add(d.anchorId);
      onToggleSelectRef.current(d.anchorId);
    }
    setDragSelecting(true);
  }, []);

  // Fired once per card entry (pointerenter does not bubble, so it is wired
  // per card with a stable handler; the id travels via data-media-id).
  const onCardPointerEnter = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d?.active) return;
    const id = e.currentTarget.getAttribute("data-media-id");
    if (!id || d.added.has(id)) return;
    d.added.add(id);
    onToggleSelectRef.current(id);
  }, []);

  // A drag ends with a click on the card under the pointer; without this the
  // viewer would open / favorite would toggle right after selecting.
  const onClickCapture = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (suppressClick.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, []);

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
      <div
        className={`grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 ${
          dragSelecting ? "select-none" : ""
        }`}
        onPointerDown={onGridPointerDown}
        onPointerMove={onGridPointerMove}
        onPointerUp={() => endDrag(true)}
        onClickCapture={onClickCapture}
        onDragStart={(e) => {
          if (dragSelecting) e.preventDefault();
        }}
      >
        {items.map((item) => (
          <MediaCard
            key={item.id}
            item={item}
            selected={selected.has(item.id)}
            onSelect={onToggleSelect}
            onToggleFavorite={onToggleFavorite}
            onOpen={onOpen}
            onPointerEnter={onCardPointerEnter}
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