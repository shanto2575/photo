import { memo } from "react";
import { Play } from "lucide-react";
import type { MediaItem } from "@/types/media";
import { Heart } from "lucide-react";
import { Check } from "lucide-react";

function formatDuration(seconds: number | null): string {
  if (!seconds || seconds <= 0) return "";
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/**
 * Memoized so a favorite toggle / grid state change re-renders only this
 * card, not the whole 40-item page (PRD §55, Phase 14). Callers must pass
 * stable callbacks (useCallback) for memoization to hold.
 */
export const MediaCard = memo(function MediaCard({
  item,
  selected,
  onSelect,
  onToggleFavorite,
  onOpen,
  onPointerEnter,
}: {
  item: MediaItem;
  selected: boolean;
  onSelect: (id: string) => void;
  onToggleFavorite: (item: MediaItem) => void;
  onOpen?: (item: MediaItem) => void;
  /** Grid-level drag-to-select; fired once per card entry. */
  onPointerEnter?: (e: React.PointerEvent<HTMLDivElement>) => void;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      data-media-id={item.id}
      aria-label={item.originalName}
      onPointerEnter={onPointerEnter}
      onClick={(e) => {
        if (e.ctrlKey || e.metaKey) onSelect(item.id);
        else onOpen?.(item);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen?.(item);
        }
      }}
      className={`group relative aspect-square overflow-hidden rounded-lg border bg-muted transition-all ${
        selected ? "ring-2 ring-blue-500" : ""
      }`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={item.thumbnailUrl}
        alt={item.originalName}
        loading="lazy"
        decoding="async"
        draggable={false}
        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
      />

      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100" />

      {selected && <div className="absolute inset-0 bg-blue-500/20" />}

      {item.type === "video" && (
        <span className="absolute bottom-1.5 left-1.5 flex items-center gap-1 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white">
          <Play className="h-3 w-3 fill-current" />
          {formatDuration(item.duration)}
        </span>
      )}

      <span
        className={`absolute left-1.5 top-1.5 transition-opacity ${
          selected
            ? "opacity-100"
            : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-within:opacity-100"
        }`}
      >
        <button
          type="button"
          aria-label={selected ? "Deselect" : "Select"}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(item.id);
          }}
          className={`flex h-5 w-5 items-center justify-center rounded-full border transition-colors ${
            selected
              ? "border-blue-500 bg-blue-500 text-white shadow-md shadow-blue-500/40"
              : "border-white/70 bg-black/40 text-white"
          }`}
        >
          {selected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
        </button>
      </span>

      <button
        type="button"
        aria-label={item.isFavorite ? "Remove from favorites" : "Add to favorites"}
        onClick={(e) => {
          e.stopPropagation();
          onToggleFavorite(item);
        }}
        className={`absolute bottom-1.5 right-1.5 rounded-full p-1.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 focus-within:opacity-100 ${
          item.isFavorite ? "text-red-500" : "text-white/80 hover:text-white"
        }`}
      >
        <Heart className={`h-4 w-4 ${item.isFavorite ? "fill-current" : ""}`} />
      </button>
    </div>
  );
});