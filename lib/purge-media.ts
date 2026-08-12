import "server-only";
import { destroyAsset } from "@/lib/cloudinary";
import { AlbumMedia } from "@/models/AlbumMedia";
import { Media, type MediaDoc } from "@/models/Media";

/**
 * Permanently removes media: Cloudinary asset (best-effort), AlbumMedia
 * references, and the Media record. Storage accounting is NOT touched here —
 * it was already decremented when the item was soft-deleted (Phase 7/11).
 * Deleting an album never deletes media, but deleting media always cleans
 * album memberships (PRD §36, §28).
 */
export async function permanentlyDeleteMedia(
  docs: MediaDoc[],
): Promise<{ destroyed: number; deleted: number }> {
  if (docs.length === 0) return { destroyed: 0, deleted: 0 };

  let destroyed = 0;
  for (const doc of docs) {
    try {
      await destroyAsset(doc.publicId, doc.type);
      destroyed += 1;
    } catch {
      // Best-effort: a Cloudinary hiccup must not leave dead DB rows behind.
    }
  }

  const ids = docs.map((d) => d._id);
  for (let i = 0; i < ids.length; i += 1000) {
    const chunk = ids.slice(i, i + 1000);
    await AlbumMedia.deleteMany({ mediaId: { $in: chunk } });
    await Media.deleteMany({ _id: { $in: chunk } });
  }

  return { destroyed, deleted: docs.length };
}