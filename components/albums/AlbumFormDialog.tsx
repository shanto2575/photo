"use client";

import { useEffect, useState } from "react";
import { Loader2, FolderPlus, Sparkles } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function AlbumFormDialog({
  open,
  onOpenChange,
  title,
  description,
  initialName = "",
  initialDescription = "",
  submitLabel,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  initialName?: string;
  initialDescription?: string;
  submitLabel: string;
  onSubmit: (name: string, description: string) => Promise<boolean>;
}) {
  const [name, setName] = useState(initialName);
  const [desc, setDesc] = useState(initialDescription);
  const [busy, setBusy] = useState(false);

  // Keep state in sync if initial values change or modal re-opens
  useEffect(() => {
    if (open) {
      setName(initialName);
      setDesc(initialDescription);
    }
  }, [open, initialName, initialDescription]);

  const close = () => {
    if (busy) return;
    onOpenChange(false);
  };

  const submit = async () => {
    const clean = name.trim();
    if (!clean || busy) return;
    setBusy(true);
    try {
      const ok = await onSubmit(clean, desc.trim());
      if (ok) onOpenChange(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-lg overflow-hidden border-border/60 bg-card/95 p-0 shadow-2xl backdrop-blur-2xl transition-all duration-300">
        {/* Top Glow Accent */}
        <div className="absolute -right-16 -top-16 size-40 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
        <div className="absolute -left-16 -bottom-16 size-40 rounded-full bg-primary/5 blur-3xl pointer-events-none" />

        {/* Header Section */}
        <div className="relative p-6 pb-4 sm:p-8 sm:pb-4 border-b border-border/40">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary shadow-inner border border-primary/20">
              <FolderPlus className="size-5" />
            </div>
            <DialogHeader className="space-y-1 text-left">
              <DialogTitle className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
                {title}
              </DialogTitle>
              <DialogDescription className="text-sm text-muted-foreground/90">
                {description}
              </DialogDescription>
            </DialogHeader>
          </div>
        </div>

        {/* Body Form */}
        <div className="relative flex flex-col gap-5 p-6 sm:p-8 py-6">
          <div className="flex flex-col gap-2">
            <Label htmlFor="album-name" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Album Name <span className="text-primary">*</span>
            </Label>
            <Input
              id="album-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Summer Vacation 2026"
              maxLength={100}
              onKeyDown={(e) => {
                if (e.key === "Enter") void submit();
              }}
              autoFocus
              className="h-11 rounded-xl border-border/60 bg-secondary/30 px-4 text-sm font-medium transition-all focus-visible:border-primary focus-visible:ring-primary/20"
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="album-description" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Description
              </Label>
              <span className="text-[11px] text-muted-foreground/60">{desc.length}/500</span>
            </div>
            <Textarea
              id="album-description"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Add a few words about this collection..."
              maxLength={500}
              rows={3}
              className="resize-none rounded-xl border-border/60 bg-secondary/30 p-3 text-sm transition-all focus-visible:border-primary focus-visible:ring-primary/20"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <DialogFooter className="relative bg-secondary/20 p-4 sm:px-8 border-t border-border/40 flex items-center justify-end gap-3">
          <Button
            variant="ghost"
            onClick={close}
            disabled={busy}
            className="h-10 rounded-xl px-4 text-sm font-medium text-muted-foreground hover:bg-secondary/80 hover:text-foreground cursor-pointer transition-all"
          >
            Cancel
          </Button>
          <Button
            onClick={() => void submit()}
            disabled={busy || !name.trim()}
            className="h-10 rounded-xl px-6 text-sm font-semibold shadow-md transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer disabled:opacity-50"
          >
            {busy && <Loader2 className="mr-2 size-4 animate-spin text-current" />}
            {submitLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}