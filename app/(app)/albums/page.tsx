"use client";

import { useState } from "react";
import { Plus, FolderPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AlbumGrid } from "@/components/albums/AlbumGrid";
import { CreateAlbumDialog } from "@/components/albums/CreateAlbumDialog";
import { useAlbums } from "@/hooks/useAlbums";

export default function AlbumsPage() {
  const { items, loading, create } = useAlbums();
  const [creating, setCreating] = useState(false);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 pb-10">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-3xl font-bold tracking-tight">Albums</h1>
          <p className="text-sm text-muted-foreground">
            Group your photos and videos into custom collections.
          </p>
        </div>
        <Button onClick={() => setCreating(true)} className="gap-2 shadow-xs">
          <Plus className="size-4" />
          New album
        </Button>
      </div>

      {/* Album Grid / Content */}
      <AlbumGrid items={items} loading={loading} onEmptyAction={() => setCreating(true)} />

      {/* Dialog */}
      <CreateAlbumDialog
        open={creating}
        onOpenChange={setCreating}
        onCreate={(name, description) => create(name, description)}
      />
    </div>
  );
}