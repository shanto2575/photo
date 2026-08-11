"use client";

import { Progress } from "@/components/ui/progress";
import { formatBytes } from "@/lib/config";
import { useSession } from "@/lib/auth-client";

export function StorageWidget({ compact = false }: { compact?: boolean }) {
  const { data: session } = useSession();
  const user = session?.user as
    | {
        storageUsed?: number;
        storageLimit?: number;
      }
    | undefined;

  const used = user?.storageUsed ?? 0;
  const limit = user?.storageLimit ?? 0;
  const percent = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;

  return (
    <div className="space-y-2 px-3">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-muted-foreground">Storage</span>
        <span className="tabular-nums text-muted-foreground">
          {formatBytes(used)} / {formatBytes(limit)}
        </span>
      </div>
      <Progress value={percent} aria-label={`${percent}% of storage used`} />
      {!compact && (
        <p className="text-xs text-muted-foreground">{percent}% used</p>
      )}
    </div>
  );
}