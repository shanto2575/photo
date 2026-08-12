import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireSession } from "@/lib/api";
import { connectToDatabase } from "@/lib/mongoose";
import { Album } from "@/models/Album";
import { AlbumMedia } from "@/models/AlbumMedia";
import { Media } from "@/models/Media";
import { serializeAlbum } from "@/lib/serialize";
import type { MediaDoc } from "@/models/Media";

const MAX_ADD_PER_REQUEST = 500;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await requireSession(request);
  if (!session.ok) return session.response;

  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid album id" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const raw = (body as { mediaIds?: unknown }).mediaIds;
  if (!Array.isArray(raw) || raw.length === 0) {
    return NextResponse.json({ error: "No media selected" }, { status: 400 });
  }
  if (raw.length > MAX_ADD_PER_REQUEST) {
    return NextResponse.json(
      { error: `Too many items (max ${MAX_ADD_PER_REQUEST} per request)` },
      { status: 400 },
    );
  }

  const mediaIds: mongoose.Types.ObjectId[] = [];
  for (const mediaId of raw) {
    if (typeof mediaId !== "string" || !mongoose.Types.ObjectId.isValid(mediaId)) {
      return NextResponse.json({ error: "Invalid media id" }, { status: 400 });
    }
    mediaIds.push(new mongoose.Types.ObjectId(mediaId));
  }

  await connectToDatabase();
  const album = await Album.findOne({
    _id: new mongoose.Types.ObjectId(id),
    userId: new mongoose.Types.ObjectId(session.user.id),
  });
  if (!album) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Every media must belong to this user and not be in trash (never trust client IDs alone).
  const ownedCount = await Media.countDocuments({
    _id: { $in: mediaIds },
    userId: new mongoose.Types.ObjectId(session.user.id),
    isDeleted: false,
  });
  if (ownedCount !== mediaIds.length) {
    return NextResponse.json({ error: "Some media are unavailable" }, { status: 403 });
  }

  // Skip already-present pairs; unique {albumId, mediaId} index protects against races.
  const existing = await AlbumMedia.find({ albumId: album._id, mediaId: { $in: mediaIds } })
    .select("mediaId")
    .lean()
    .exec();
  const existingIds = new Set(existing.map((e) => e.mediaId.toString()));
  const toAdd = mediaIds.filter((m) => !existingIds.has(m.toString()));

  let added = 0;
  if (toAdd.length > 0) {
    try {
      const result = await AlbumMedia.insertMany(
        toAdd.map((mediaId) => ({ albumId: album._id, mediaId })),
        { ordered: false },
      );
      added = result.length;
    } catch (err) {
      // Partial inserts still succeed; count what actually landed.
      if (err instanceof mongoose.mongo.MongoBulkWriteError) {
        added = err.insertedCount;
      } else {
        throw err;
      }
    }
  }

  // Auto-set the cover from the first added item when the album has none.
  if (!album.coverMediaId && toAdd.length > 0) {
    album.coverMediaId = toAdd[0];
    await album.save();
  }

  const itemCount = await AlbumMedia.countDocuments({ albumId: album._id });
  const firstMember = await AlbumMedia.findOne({ albumId: album._id })
    .sort({ createdAt: -1 })
    .select("mediaId")
    .lean()
    .exec();
  let cover: Pick<MediaDoc, "publicId" | "type"> | null = null;
  if (firstMember) {
    const doc = await Media.findById(firstMember.mediaId).select("publicId type").lean().exec();
    if (doc) cover = doc;
  }

  return NextResponse.json({
    added,
    album: serializeAlbum(album, { itemCount, coverMedia: cover }),
  });
}
