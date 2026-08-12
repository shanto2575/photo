"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import type { AlbumItem } from "@/types/album";

export function AddToAlbumDialog({
  open,
  onOpenChange,
  mediaIds,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mediaIds: string[];
}) {
  const [albums, setAlbums] = useState<AlbumItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<string>("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    void (async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/albums");
        if (!res.ok) throw new Error(`Failed to load albums (HTTP ${res.status})`);
        const data = (await res.json()) as { items: AlbumItem[] };
        setAlbums(data.items);
      } catch {
        toast.error("Failed to load albums");
      } finally {
        setLoading(false);
      }
    })();
  }, [open]);

  const submit = async () => {
    if (!selected || mediaIds.length === 0) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/albums/${selected}/media`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mediaIds }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        toast.error(body?.error ?? "Failed to add to album");
        return;
      }
      const { added } = (await res.json()) as { added: number };
      toast.success(`${added} item${added === 1 ? "" : "s"} added to album`);
      onOpenChange(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!busy) {
          if (o) {
            setSelected("");
            setBusy(false);
          }
          onOpenChange(o);
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add to album</DialogTitle>
          <DialogDescription>
            Add {mediaIds.length} item{mediaIds.length === 1 ? "" : "s"} to an album.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : albums.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            No albums yet — create one from the Albums page first.
          </p>
        ) : (
          <RadioGroup value={selected} onValueChange={setSelected} className="flex flex-col gap-2 py-2">
            {albums.map((album) => (
              <Label
                key={album.id}
                htmlFor={`album-${album.id}`}
                className="flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors hover:bg-accent has-[[data-state=checked]]:border-primary"
              >
                <RadioGroupItem value={album.id} id={`album-${album.id}`} />
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{album.name}</span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {album.itemCount} item{album.itemCount === 1 ? "" : "s"}
                </span>
              </Label>
            ))}
          </RadioGroup>
        )}

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={() => void submit()} disabled={busy || !selected || loading}>
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Add to album
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
