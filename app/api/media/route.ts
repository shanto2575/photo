import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireSession } from "@/lib/api";
import { connectToDatabase } from "@/lib/mongoose";
import { fetchResource, mediaFolder } from "@/lib/cloudinary";
import { Media, type MediaDoc } from "@/models/Media";
import { Album } from "@/models/Album";
import { AlbumMedia } from "@/models/AlbumMedia";
import { updateStorageUsed } from "@/lib/storage";
import { serializeMedia } from "@/lib/serialize";
import { parseMediaQuery } from "@/lib/media-query";

export async function POST(request: Request) {
  const session = await requireSession(request);
  if (!session.ok) return session.response;
  const userId = session.user.id;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const { publicId, type, originalName, albumId } = (body ?? {}) as {
    publicId?: unknown;
    type?: unknown;
    originalName?: unknown;
    albumId?: unknown;
  };
  if (typeof publicId !== "string" || !publicId) {
    return NextResponse.json({ error: "publicId is required" }, { status: 400 });
  }
  if (type !== "image" && type !== "video") {
    return NextResponse.json({ error: "type must be image or video" }, { status: 400 });
  }
  if (albumId !== undefined && (typeof albumId !== "string" || !albumId)) {
    return NextResponse.json({ error: "Invalid album id" }, { status: 400 });
  }
  // Optional original filename (PRD §23: preserve on download/zip).
  const safeName =
    typeof originalName === "string" && originalName.trim()
      ? originalName.trim().slice(0, 200).replace(/[\/\\]/g, "_")
      : null;

  // Defense-in-depth: the folder prefix must match THIS user (PRD §77.7).
  if (!publicId.startsWith(`${mediaFolder(userId)}/`)) {
    return NextResponse.json({ error: "publicId folder mismatch" }, { status: 403 });
  }

  let info;
  try {
    info = await fetchResource(publicId, type);
  } catch {
    return NextResponse.json({ error: "Asset not found in Cloudinary" }, { status: 404 });
  }
  if (info.type !== "authenticated") {
    return NextResponse.json({ error: "Asset must be authenticated" }, { status: 403 });
  }

  await connectToDatabase();

  // Uploading from inside an album: attach the new media to it, but NEVER to
  // an album the caller does not own (404 keeps existence private).
  let album: Awaited<ReturnType<typeof Album.findOne>> | null = null;
  if (albumId) {
    if (!mongoose.Types.ObjectId.isValid(albumId)) {
      return NextResponse.json({ error: "Invalid album id" }, { status: 400 });
    }
    album = await Album.findOne({
      _id: new mongoose.Types.ObjectId(albumId),
      userId: new mongoose.Types.ObjectId(userId),
    });
    if (!album) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
  }

  const existing = await Media.findOne({ publicId });
  if (existing) {
    return NextResponse.json(
      { error: "Asset already registered", media: serializeMedia(existing) },
      { status: 409 },
    );
  }

  const doc = await Media.create({
    userId: new mongoose.Types.ObjectId(userId),
    type,
    originalName: safeName ?? (publicId.split("/").pop() ?? publicId),
    url: info.secureUrl,
    thumbnailUrl: "",
    publicId,
    resourceType: info.resourceType,
    format: info.format,
    size: info.bytes,
    width: info.width ?? 0,
    height: info.height ?? 0,
    duration: type === "video" ? info.duration : null,
    isFavorite: false,
    isDeleted: false,
    deletedAt: null,
  } satisfies Omit<MediaDoc, "_id" | "createdAt" | "updatedAt">);

  await updateStorageUsed(userId, info.bytes);

  let addedToAlbum = false;
  if (album) {
    // Unique {albumId, mediaId} index makes duplicates impossible; the media
    // is brand-new, so a conflict can only be a race with the add-to-album
    // endpoint — treat it as already attached instead of failing the upload.
    try {
      await AlbumMedia.create({ albumId: album._id, mediaId: doc._id });
      addedToAlbum = true;
    } catch (err) {
      if (!(err instanceof mongoose.mongo.MongoServerError && err.code === 11000)) {
        throw err;
      }
      addedToAlbum = true; // already a member — nothing to do
    }
    if (!album.coverMediaId) {
      album.coverMediaId = doc._id;
      await album.save();
    }
  }

  return NextResponse.json(
    { media: serializeMedia(doc), addedToAlbum },
    { status: 201 },
  );
}

export async function GET(request: Request) {
  const session = await requireSession(request);
  if (!session.ok) return session.response;
  const userId = session.user.id;

  const url = new URL(request.url);
  const { filter, sort, page, limit } = parseMediaQuery(url, userId, { isDeleted: false });

  await connectToDatabase();

  // Lightweight mode: return every _id of the current filter for "Select All".
  // Bounded loop (cap 20 pages × 1000) to keep memory sane on huge libraries.
  if (url.searchParams.get("select") === "ids") {
    if (url.searchParams.get("page") || url.searchParams.get("limit")) {
      return NextResponse.json({ error: "select=ids ignores page/limit" }, { status: 400 });
    }
    const ids: string[] = [];
    for (let p = 0; p < 20; p += 1) {
      const batch = (await Media.find(filter)
        .select("_id")
        .sort(sort)
        .skip(p * 1000)
        .limit(1000)
        .lean()
        .exec()) as { _id: mongoose.Types.ObjectId }[];
      ids.push(...batch.map((d) => d._id.toString()));
      if (batch.length < 1000) break;
    }
    return NextResponse.json(
      { ids, total: ids.length },
      { headers: { "Cache-Control": "no-store" } }, // private, always-fresh (Phase 14)
    );
  }

  const [docs, total] = await Promise.all([
    Media.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean()
      .exec() as Promise<MediaDoc[]>,
    Media.countDocuments(filter),
  ]);

  return NextResponse.json({
    items: docs.map((doc) => serializeMedia(doc)),
    total,
    page,
    limit,
    hasMore: page * limit < total,
  }, { headers: { "Cache-Control": "no-store" } }); // private, always-fresh (Phase 14)
}