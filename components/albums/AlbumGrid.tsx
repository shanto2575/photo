import { AlbumCard } from "@/components/albums/AlbumCard";
import { AlbumSkeletonGrid } from "@/components/albums/AlbumSkeletonGrid";
import { EmptyState } from "@/components/media/EmptyState";
import { FolderPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AlbumItem } from "@/types/album";

export function AlbumGrid({
  items,
  loading,
  onEmptyAction,
}: {
  items: AlbumItem[];
  loading: boolean;
  onEmptyAction: () => void;
}) {
  if (loading) return <AlbumSkeletonGrid />;

  if (items.length === 0) {
    return (
      <EmptyState
        title="You don't have any albums yet."
        description="Group your media into albums to keep everything organized."
        actionLabel="Create album"
        onAction={onEmptyAction}
      />
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {items.map((album) => (
        <AlbumCard key={album.id} album={album} />
      ))}
      {/* <Button variant="outline" onClick={onEmptyAction} className="aspect-square flex-col gap-2 text-muted-foreground">
        <FolderPlus className="h-6 w-6" />
        New album
      </Button> */}
    </div>
  );
}
