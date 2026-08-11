export const config = {
  maxImageSizeMb: Number(process.env.MAX_IMAGE_SIZE_MB ?? 20),
  maxVideoSizeMb: Number(process.env.MAX_VIDEO_SIZE_MB ?? 500),
  maxFilesPerBatch: Number(process.env.MAX_FILES_PER_BATCH ?? 50),
  storageLimitGb: Number(process.env.STORAGE_LIMIT_GB ?? 10),
  trashRetentionDays: Number(process.env.TRASH_RETENTION_DAYS ?? 30),
} as const;

export const supportedImageFormats = ["jpg", "jpeg", "png", "webp", "gif"] as const;
export const supportedVideoFormats = ["mp4", "mov", "webm"] as const;

export function isSupportedImageFormat(format: string): boolean {
  return (supportedImageFormats as readonly string[]).includes(format.toLowerCase());
}

export function isSupportedVideoFormat(format: string): boolean {
  return (supportedVideoFormats as readonly string[]).includes(format.toLowerCase());
}

export const storageLimitBytes = config.storageLimitGb * 1024 ** 3;

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** i).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}