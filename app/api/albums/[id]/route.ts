import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireSession } from "@/lib/api";
import { connectToDatabase } from "@/lib/mongoose";
import { Album } from "@/models/Album";
import { AlbumMedia } from "@/models/AlbumMedia";
import { Media } from "@/models/Media";
import { serializeAlbum, serializeMedia } from "@/lib/serialize";
import type { AlbumDoc } from "@/models/Album";
import type { MediaDoc } from "@/models/Media";

async function findOwnedAlbum(
  albumId: string,
  userId: string,
): Promise<{ ok: true; album: AlbumDoc } | { ok: false; response: NextResponse }> {
  if (!mongoose.Types.ObjectId.isValid(albumId)) {
    return { ok: false, response: NextResponse.json({ error: "Invalid album id" }, { status: 400 }) };
  }
  await connectToDatabase();
  const album = await Album.findOne({
    _id: new mongoose.Types.ObjectId(albumId),
    userId: new mongoose.Types.ObjectId(userId),
  }).lean();
  if (!album) {
    return { ok: false, response: NextResponse.json({ error: "Not found" }, { status: 404 }) };
  }
  return { ok: true, album };
}

async function coverForAlbum(album: AlbumDoc): Promise<Pick<MediaDoc, "publicId" | "type"> | null> {
  if (album.coverMediaId) {
    const doc = await Media.findById(album.coverMediaId).select("publicId type").lean().exec();
    if (doc) return doc;
  }
  // `_id` tie-breaker keeps the latest membership deterministic when several
  // were added in the same millisecond (insertMany batches).
  const latest = await AlbumMedia.findOne({ albumId: album._id })
    .sort({ createdAt: -1, _id: -1 })
    .select("mediaId")
    .lean()
    .exec();
  if (!latest) return null;
  const doc = await Media.findById(latest.mediaId).select("publicId type").lean().exec();
  return doc ?? null;
}

/** Album page: album info + paginated media in membership order (newest added first). */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await requireSession(request);
  if (!session.ok) return session.response;

  const { id } = await params;
  const owned = await findOwnedAlbum(id, session.user.id);
  if (!owned.ok) return owned.response;
  const { album } = owned;

  const url = new URL(request.url);
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1) || 1);
  const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit") ?? 40) || 40));

  // `_id` tie-breaker: memberships inserted in the same millisecond (batch
  // add) must still paginate deterministically — a bare createdAt sort could
  // straddle page boundaries, duplicating a media key on the album page.
  const [memberships, total] = await Promise.all([
    AlbumMedia.find({ albumId: album._id })
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select("mediaId")
      .lean()
      .exec(),
    AlbumMedia.countDocuments({ albumId: album._id }),
  ]);

  const mediaIds = memberships.map((m) => m.mediaId);
  let items: MediaDoc[] = [];
  if (mediaIds.length > 0) {
    const byId = new Map<string, MediaDoc>();
    const docs = (await Media.find({
      _id: { $in: mediaIds },
      userId: new mongoose.Types.ObjectId(session.user.id),
      isDeleted: false,
    })
      .lean()
      .exec()) as MediaDoc[];
    for (const doc of docs) byId.set(doc._id.toString(), doc);
    items = memberships
      .map((m) => byId.get(m.mediaId.toString()))
      .filter((d): d is MediaDoc => Boolean(d));
  }

  const cover = await coverForAlbum(album);
  return NextResponse.json({
    album: serializeAlbum(album, { itemCount: total, coverMedia: cover }),
    items: items.map(serializeMedia),
    total,
    page,
    limit,
    hasMore: page * limit < total,
  });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await requireSession(request);
  if (!session.ok) return session.response;

  const { id } = await params;
  const owned = await findOwnedAlbum(id, session.user.id);
  if (!owned.ok) return owned.response;
  const { album } = owned;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const { name, description, coverMediaId } = (body ?? {}) as {
    name?: unknown;
    description?: unknown;
    coverMediaId?: unknown;
  };

  const update: Partial<Pick<AlbumDoc, "name" | "description" | "coverMediaId">> = {};
  if (name !== undefined) {
    if (typeof name !== "string" || !name.trim()) {
      return NextResponse.json({ error: "Album name is required" }, { status: 400 });
    }
    update.name = name.trim().slice(0, 100);
  }
  if (description !== undefined) {
    if (typeof description !== "string") {
      return NextResponse.json({ error: "Invalid description" }, { status: 400 });
    }
    update.description = description.trim().slice(0, 500);
  }
  if (coverMediaId !== undefined) {
    if (coverMediaId !== null) {
      if (typeof coverMediaId !== "string" || !mongoose.Types.ObjectId.isValid(coverMediaId)) {
        return NextResponse.json({ error: "Invalid coverMediaId" }, { status: 400 });
      }
      const membership = await AlbumMedia.findOne({
        albumId: album._id,
        mediaId: new mongoose.Types.ObjectId(coverMediaId),
      });
      if (!membership) {
        return NextResponse.json(
          { error: "Cover media must be in the album" },
          { status: 400 },
        );
      }
    }
    update.coverMediaId = coverMediaId === null ? null : new mongoose.Types.ObjectId(coverMediaId);
  }

  const updated = await Album.findOneAndUpdate({ _id: album._id }, { $set: update }, { new: true });
  if (!updated) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const [itemCount, cover] = await Promise.all([
    AlbumMedia.countDocuments({ albumId: album._id }),
    coverForAlbum(updated),
  ]);
  return NextResponse.json({
    album: serializeAlbum(updated, { itemCount, coverMedia: cover }),
  });
}

/** Deleting an album never deletes the media (PRD §28). */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await requireSession(request);
  if (!session.ok) return session.response;

  const { id } = await params;
  const owned = await findOwnedAlbum(id, session.user.id);
  if (!owned.ok) return owned.response;
  const { album } = owned;

  await Promise.all([
    Album.deleteOne({ _id: album._id }),
    AlbumMedia.deleteMany({ albumId: album._id }),
  ]);

  return NextResponse.json({ deleted: true });
}
