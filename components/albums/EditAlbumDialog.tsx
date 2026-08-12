"use client";

import { useState } from "react";
import { AlbumFormDialog } from "@/components/albums/AlbumFormDialog";

export function EditAlbumDialog({
  open,
  onOpenChange,
  albumId,
  initialName,
  initialDescription,
  onRename,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  albumId: string;
  initialName: string;
  initialDescription: string;
  onRename: (id: string, name: string, description: string) => Promise<boolean>;
}) {
  // Re-seed the form each time the dialog opens.
  const [seed, setSeed] = useState({ name: initialName, description: initialDescription });

  return (
    <AlbumFormDialog
      open={open}
      onOpenChange={(o) => {
        if (o) setSeed({ name: initialName, description: initialDescription });
        onOpenChange(o);
      }}
      title="Edit album"
      description="Update the album name or description."
      initialName={seed.name}
      initialDescription={seed.description}
      submitLabel="Save"
      onSubmit={(name, description) => onRename(albumId, name, description)}
    />
  );
}
