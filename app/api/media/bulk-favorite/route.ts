import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireSession } from "@/lib/api";
import { connectToDatabase } from "@/lib/mongoose";
import { Media } from "@/models/Media";
import { requireAllOwnedMedia } from "@/lib/permissions";

export async function POST(request: Request) {
  const session = await requireSession(request);
  if (!session.ok) return session.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const { ids, favorite } = body as { ids?: unknown; favorite?: unknown };
  if (!Array.isArray(ids) || ids.length === 0) {
    return NextResponse.json({ error: "No items selected" }, { status: 400 });
  }

  // Every id must resolve to live media owned by this user (PRD §60) —
  // a mixed selection is rejected as a whole.
  const owned = await requireAllOwnedMedia(session.user.id, ids as string[]);
  if (!owned.ok) return owned.response;

  const value = favorite === false ? false : true;
  await connectToDatabase();
  const res = await Media.updateMany(
    {
      _id: { $in: owned.docs.map((d) => d._id) },
      userId: new mongoose.Types.ObjectId(session.user.id),
    },
    { $set: { isFavorite: value } },
  );

  return NextResponse.json({ updated: res.modifiedCount });
}