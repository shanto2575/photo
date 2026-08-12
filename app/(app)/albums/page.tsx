"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AlbumGrid } from "@/components/albums/AlbumGrid";
import { CreateAlbumDialog } from "@/components/albums/CreateAlbumDialog";
import { useAlbums } from "@/hooks/useAlbums";

export default function AlbumsPage() {
  const { items, loading, create } = useAlbums();
  const [creating, setCreating] = useState(false);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Albums</h1>
          <p className="text-sm text-muted-foreground">Group your media into collections.</p>
        </div>
        <Button size="sm" onClick={() => setCreating(true)}>
          <Plus className="mr-1.5 h-4 w-4" />
          New album
        </Button>
      </div>

      <AlbumGrid items={items} loading={loading} onEmptyAction={() => setCreating(true)} />

      <CreateAlbumDialog
        open={creating}
        onOpenChange={setCreating}
        onCreate={(name, description) => create(name, description)}
      />
    </div>
  );
}
