import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireSession } from "@/lib/api";
import { connectToDatabase } from "@/lib/mongoose";
import { Album } from "@/models/Album";
import { AlbumMedia } from "@/models/AlbumMedia";
import { Media } from "@/models/Media";
import { createZipResponse, MAX_ZIP_ITEMS } from "@/lib/zip";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await requireSession(request);
  if (!session.ok) return session.response;

  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid album id" }, { status: 400 });
  }

  await connectToDatabase();
  const album = await Album.findOne({
    _id: new mongoose.Types.ObjectId(id),
    userId: new mongoose.Types.ObjectId(session.user.id),
  }).lean();
  if (!album) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const memberships = await AlbumMedia.find({ albumId: album._id })
    .select("mediaId")
    .lean()
    .exec();
  if (memberships.length === 0) {
    return NextResponse.json({ error: "Album is empty" }, { status: 400 });
  }
  if (memberships.length > MAX_ZIP_ITEMS) {
    return NextResponse.json(
      { error: `Too many items (max ${MAX_ZIP_ITEMS} per download)` },
      { status: 400 },
    );
  }

  const docs = await Media.find({
    _id: { $in: memberships.map((m) => m.mediaId) },
    userId: new mongoose.Types.ObjectId(session.user.id),
    isDeleted: false,
  })
    .lean()
    .exec();

  const safeName = album.name.trim().replace(/[^\w-]+/g, "-").replace(/^-+|-+$/g, "") || "album";
  const date = new Date().toISOString().slice(0, 10);
  return createZipResponse(docs, `${safeName}-${date}.zip`);
}
