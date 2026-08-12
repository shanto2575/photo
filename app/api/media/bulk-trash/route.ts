import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireSession } from "@/lib/api";
import { connectToDatabase } from "@/lib/mongoose";
import { Media } from "@/models/Media";
import { requireAllOwnedMedia } from "@/lib/permissions";
import { updateStorageUsed } from "@/lib/storage";

export async function POST(request: Request) {
  const session = await requireSession(request);
  if (!session.ok) return session.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const { ids } = body as { ids?: unknown };
  if (!Array.isArray(ids) || ids.length === 0) {
    return NextResponse.json({ error: "No items selected" }, { status: 400 });
  }

  // Every id must resolve to live media owned by this user (PRD §60) —
  // a mixed selection is rejected as a whole.
  const owned = await requireAllOwnedMedia(session.user.id, ids as string[]);
  if (!owned.ok) return owned.response;

  const freed = owned.docs.reduce((sum, d) => sum + d.size, 0);
  await connectToDatabase();
  await Media.updateMany(
    {
      _id: { $in: owned.docs.map((d) => d._id) },
      userId: new mongoose.Types.ObjectId(session.user.id),
    },
    { $set: { isDeleted: true, deletedAt: new Date() } },
  );
  await updateStorageUsed(session.user.id, -freed);

  return NextResponse.json({ trashed: owned.docs.length, freed });
}