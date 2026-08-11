import { formatBytes } from "@/lib/config";
import type { MediaItem } from "@/types/media";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function formatDuration(seconds: number | null): string {
  if (!seconds || seconds <= 0) return "—";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.round(seconds % 60);
  return h > 0
    ? `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`
    : `${m}:${s.toString().padStart(2, "0")}`;
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="truncate text-right font-medium">{value}</dd>
    </div>
  );
}

export function MediaDetails({ item }: { item: MediaItem }) {
  const resolution =
    item.width > 0 && item.height > 0 ? `${item.width} × ${item.height}` : "—";
  return (
    <dl className="space-y-2">
      <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Details
      </div>
      <Row label="File name" value={item.originalName} />
      <Row label="Type" value={item.type === "image" ? "Image" : "Video"} />
      <Row label="Format" value={item.format.toUpperCase()} />
      <Row label="Size" value={formatBytes(item.size)} />
      <Row label="Resolution" value={resolution} />
      {item.type === "video" && <Row label="Duration" value={formatDuration(item.duration)} />}
      <Row label="Uploaded" value={formatDate(item.createdAt)} />
      <Row label="Album" value="—" />
    </dl>
  );
}