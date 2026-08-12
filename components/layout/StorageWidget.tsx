"use client";

import { Progress } from "@/components/ui/progress";
import { formatBytes } from "@/lib/config";
import { useStorage } from "@/hooks/useStorage";

export function StorageWidget({ compact = false }: { compact?: boolean }) {
  const { data, loading } = useStorage();

  return (
    <div className="space-y-2 px-3" aria-busy={loading}>
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-muted-foreground">Storage</span>
        <span className="tabular-nums text-muted-foreground">
          {data ? `${formatBytes(data.used)} / ${formatBytes(data.limit)}` : "…"}
        </span>
      </div>
      <Progress
        value={loading ? 0 : data?.percent ?? 0}
        aria-label={`${data?.percent ?? 0}% of storage used`}
      />
      {!compact && (
        <p className="text-xs text-muted-foreground">
          {loading ? "Loading…" : `${data?.percent ?? 0}% used`}
        </p>
      )}
      {!compact && data && (
        <p className="text-[11px] text-muted-foreground/80">
          Images {formatBytes(data.images)} · Videos {formatBytes(data.videos)}
        </p>
      )}
    </div>
  );
}