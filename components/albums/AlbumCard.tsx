import Link from "next/link";
import { Folder } from "lucide-react";
import type { AlbumItem } from "@/types/album";

export function AlbumCard({ album }: { album: AlbumItem }) {
  return (
    <Link
      href={`/albums/${album.id}`}
      className="group flex flex-col gap-2 rounded-xl border bg-card p-3 transition-colors hover:bg-accent/50"
      aria-label={`Album ${album.name}, ${album.itemCount} items`}
    >
      <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-muted">
        {album.coverThumbnailUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={album.coverThumbnailUrl}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
          />
        ) : (
          <Folder className="h-12 w-12 text-muted-foreground/50" aria-hidden="true" />
        )}
      </div>
      <div className="flex items-baseline justify-between gap-2 px-1">
        <span className="truncate text-sm font-medium">{album.name}</span>
        <span className="shrink-0 text-xs text-muted-foreground">
          {album.itemCount} item{album.itemCount === 1 ? "" : "s"}
        </span>
      </div>
    </Link>
  );
}
