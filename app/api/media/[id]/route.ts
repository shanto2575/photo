import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireSession } from "@/lib/api";
import { connectToDatabase } from "@/lib/mongoose";
import { Media } from "@/models/Media";
import { updateStorageUsed } from "@/lib/storage";

/** Soft delete → trash (PRD §53). Storage is freed; restore re-adds it (Phase 11). */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await requireSession(request);
  if (!session.ok) return session.response;

  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid media id" }, { status: 400 });
  }

  await connectToDatabase();
  const doc = await Media.findOneAndUpdate(
    {
      _id: new mongoose.Types.ObjectId(id),
      userId: new mongoose.Types.ObjectId(session.user.id),
      isDeleted: false,
    },
    { isDeleted: true, deletedAt: new Date() },
    { new: true },
  );
  if (!doc) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await updateStorageUsed(session.user.id, -doc.size);

  return NextResponse.json({ deleted: true });
}