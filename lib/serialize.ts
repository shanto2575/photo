import "server-only";
import { imageThumbUrl, videoPosterUrl, getSignedMediaUrl } from "@/lib/cloudinary";
import type { MediaDoc } from "@/models/Media";
import type { MediaItem } from "@/types/media";

/** Regenerates fresh signed URLs for a media doc (PRD: ~30-day, per fetch). */
export function toMediaItem(doc: MediaDoc): MediaItem {
  const signedUrl = getSignedMediaUrl(doc.publicId, { resourceType: doc.type });
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    type: doc.type,
    originalName: doc.originalName,
    url: signedUrl,
    thumbnailUrl:
      doc.type === "video"
        ? videoPosterUrl(doc.publicId)
        : imageThumbUrl(doc.publicId),
    publicId: doc.publicId,
    resourceType: doc.resourceType,
    format: doc.format,
    size: doc.size,
    width: doc.width,
    height: doc.height,
    duration: doc.duration,
    isFavorite: doc.isFavorite,
    isDeleted: doc.isDeleted,
    deletedAt: doc.deletedAt?.toISOString() ?? null,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export const serializeMedia = toMediaItem;