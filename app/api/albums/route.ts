import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireSession } from "@/lib/api";
import { connectToDatabase } from "@/lib/mongoose";
import { Album, type AlbumDoc } from "@/models/Album";
import { AlbumMedia } from "@/models/AlbumMedia";
import { Media, type MediaDoc } from "@/models/Media";
import { serializeAlbum } from "@/lib/serialize";
import type { AlbumItem } from "@/types/album";

const MAX_NAME_LENGTH = 100;
const MAX_DESCRIPTION_LENGTH = 500;

interface CoverMediaMap {
  /** latest-added media per album (AlbumMedia rows sorted by createdAt desc) */
  latest: Map<string, mongoose.Types.ObjectId>;
  docs: Map<string, Pick<MediaDoc, "publicId" | "type">>;
}

/** itemCount + cover resolution in one pass; no per-album queries. */
async function buildAlbumCards(albums: AlbumDoc[]): Promise<AlbumItem[]> {
  if (albums.length === 0) return [];
  const albumIds = albums.map((a) => a._id);

  const [memberships, countRows] = await Promise.all([
    AlbumMedia.find({ albumId: { $in: albumIds } })
      .sort({ createdAt: -1, _id: -1 })
      .select("albumId mediaId")
      .lean()
      .exec(),
    AlbumMedia.aggregate([
      { $match: { albumId: { $in: albumIds } } },
      { $group: { _id: "$albumId", count: { $sum: 1 } } },
    ]),
  ]);

  const latest = new Map<string, mongoose.Types.ObjectId>();
  const counts = new Map<string, number>();
  for (const row of memberships) {
    const key = row.albumId.toString();
    if (!latest.has(key)) latest.set(key, row.mediaId);
  }
  for (const row of countRows) counts.set(row._id.toString(), row.count);

  // Cover = stored coverMediaId when still in the album, else latest added.
  const coverIds = new Set<mongoose.Types.ObjectId>();
  for (const album of albums) {
    const latestId = latest.get(album._id.toString());
    if (album.coverMediaId) coverIds.add(album.coverMediaId);
    if (latestId) coverIds.add(latestId);
  }

  const coverMap: CoverMediaMap = { latest, docs: new Map() };
  if (coverIds.size > 0) {
    const docs = await Media.find({ _id: { $in: [...coverIds] } })
      .select("publicId type")
      .lean()
      .exec();
    for (const doc of docs) coverMap.docs.set(doc._id.toString(), doc);
  }

  return albums.map((album) => {
    const key = album._id.toString();
    let cover: Pick<MediaDoc, "publicId" | "type"> | null =
      coverMap.docs.get(album.coverMediaId?.toString() ?? "") ?? null;
    if (!cover) {
      const latestId = coverMap.latest.get(key);
      if (latestId) cover = coverMap.docs.get(latestId.toString()) ?? null;
    }
    return serializeAlbum(album, { itemCount: counts.get(key) ?? 0, coverMedia: cover });
  });
}

export async function GET(request: Request) {
  const session = await requireSession(request);
  if (!session.ok) return session.response;

  await connectToDatabase();
  const albums = await Album.find({ userId: new mongoose.Types.ObjectId(session.user.id) })
    .sort({ createdAt: -1 })
    .lean()
    .exec();

  return NextResponse.json({ items: await buildAlbumCards(albums) });
}

export async function POST(request: Request) {
  const session = await requireSession(request);
  if (!session.ok) return session.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const { name, description } = (body ?? {}) as { name?: unknown; description?: unknown };

  if (typeof name !== "string" || !name.trim()) {
    return NextResponse.json({ error: "Album name is required" }, { status: 400 });
  }
  const cleanName = name.trim();
  if (cleanName.length > MAX_NAME_LENGTH) {
    return NextResponse.json(
      { error: `Album name must be ${MAX_NAME_LENGTH} characters or fewer` },
      { status: 400 },
    );
  }
  let cleanDescription = "";
  if (description !== undefined && description !== null) {
    if (typeof description !== "string") {
      return NextResponse.json({ error: "Invalid description" }, { status: 400 });
    }
    cleanDescription = description.trim().slice(0, MAX_DESCRIPTION_LENGTH);
  }

  await connectToDatabase();
  const doc = await Album.create({
    userId: new mongoose.Types.ObjectId(session.user.id),
    name: cleanName,
    description: cleanDescription,
    coverMediaId: null,
  });

  return NextResponse.json(
    { album: serializeAlbum(doc, { itemCount: 0, coverMedia: null }) },
    { status: 201 },
  );
}
