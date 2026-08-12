import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireSession } from "@/lib/api";
import { connectToDatabase } from "@/lib/mongoose";
import { Album } from "@/models/Album";
import { AlbumMedia } from "@/models/AlbumMedia";

/** Remove a single media item from an album (membership only; media itself is kept). */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string; mediaId: string }> },
) {
  const session = await requireSession(request);
  if (!session.ok) return session.response;

  const { id, mediaId } = await params;
  if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(mediaId)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  await connectToDatabase();
  const album = await Album.findOne({
    _id: new mongoose.Types.ObjectId(id),
    userId: new mongoose.Types.ObjectId(session.user.id),
  });
  if (!album) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const result = await AlbumMedia.deleteOne({
    albumId: album._id,
    mediaId: new mongoose.Types.ObjectId(mediaId),
  });
  if (result.deletedCount === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Drop a stale cover reference when the cover itself is removed.
  if (album.coverMediaId && album.coverMediaId.toString() === mediaId) {
    album.coverMediaId = null;
    await album.save();
  }

  return NextResponse.json({ removed: true });
}
