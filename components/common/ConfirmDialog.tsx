"use client";

import { AlertTriangle } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={(o) => (o ? undefined : onCancel())}>
      <AlertDialogContent className="sm:max-w-md rounded-2xl border border-border/50 bg-gradient-to-b from-card/95 via-card/90 to-card/80 p-6 backdrop-blur-2xl shadow-2xl">
        <AlertDialogHeader className="flex flex-col gap-2 pb-2">
          <div className="flex items-center gap-3">
            <div className={`flex size-10 items-center justify-center rounded-xl shadow-inner ${
              destructive 
                ? "bg-destructive/10 text-destructive ring-4 ring-destructive/5" 
                : "bg-primary/10 text-primary ring-4 ring-primary/5"
            }`}>
              <AlertTriangle className="size-5" />
            </div>
            <div>
              <AlertDialogTitle className="text-xl font-bold tracking-tight">{title}</AlertDialogTitle>
              {description && (
                <AlertDialogDescription className="text-xs text-muted-foreground/90 pt-0.5 leading-relaxed">
                  {description}
                </AlertDialogDescription>
              )}
            </div>
          </div>
        </AlertDialogHeader>

        <AlertDialogFooter className="flex items-center gap-2 pt-4 sm:justify-end">
          <AlertDialogCancel 
            onClick={onCancel}
            className="cursor-pointer rounded-xl h-10 px-4 border-border/60 bg-transparent text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-all font-medium mt-0"
          >
            {cancelLabel}
          </AlertDialogCancel>
          <AlertDialogAction
            className={`cursor-pointer rounded-xl h-10 px-5 shadow-xs font-medium transition-all hover:scale-[1.02] active:scale-[0.98] ${
              destructive 
                ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" 
                : ""
            }`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}