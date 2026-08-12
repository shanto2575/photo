import "server-only";
import { imageThumbUrl, videoPosterUrl, getSignedMediaUrl } from "@/lib/cloudinary";
import type { AlbumDoc } from "@/models/Album";
import type { MediaDoc } from "@/models/Media";
import type { AlbumItem } from "@/types/album";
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

export interface AlbumSerializeExtra {
  itemCount: number;
  /** Cover media (doc) — must belong to the album for the thumbnail to match. */
  coverMedia?: Pick<MediaDoc, "publicId" | "type"> | null;
}

/** Client-safe album record; cover thumbnail is a fresh signed URL. */
export function serializeAlbum(
  doc: AlbumDoc,
  { itemCount, coverMedia }: AlbumSerializeExtra,
): AlbumItem {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    name: doc.name,
    description: doc.description,
    coverMediaId: doc.coverMediaId?.toString() ?? null,
    coverThumbnailUrl: coverMedia
      ? coverMedia.type === "video"
        ? videoPosterUrl(coverMedia.publicId)
        : imageThumbUrl(coverMedia.publicId)
      : null,
    itemCount,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}