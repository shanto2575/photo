"use client";

import { useState } from "react";
import { AlbumFormDialog } from "@/components/albums/AlbumFormDialog";

export function CreateAlbumDialog({
  open,
  onOpenChange,
  onCreate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (name: string, description: string) => Promise<boolean>;
}) {
  const [resetKey, setResetKey] = useState(0);

  return (
    <AlbumFormDialog
      key={resetKey}
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (o) setResetKey((k) => k + 1);
      }}
      title="Create album"
      description="Albums help you group related photos and videos."
      submitLabel="Create album"
      onSubmit={onCreate}
    />
  );
}
