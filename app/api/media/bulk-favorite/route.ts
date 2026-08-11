import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireSession } from "@/lib/api";
import { connectToDatabase } from "@/lib/mongoose";
import { Media } from "@/models/Media";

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
  const oids: mongoose.Types.ObjectId[] = [];
  for (const id of ids) {
    if (typeof id !== "string" || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid media id" }, { status: 400 });
    }
    oids.push(new mongoose.Types.ObjectId(id));
  }
  const value = favorite === false ? false : true;

  await connectToDatabase();
  const res = await Media.updateMany(
    {
      _id: { $in: oids },
      userId: new mongoose.Types.ObjectId(session.user.id),
      isDeleted: false,
    },
    { $set: { isFavorite: value } },
  );

  return NextResponse.json({ updated: res.modifiedCount });
}