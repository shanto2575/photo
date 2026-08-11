import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireSession } from "@/lib/api";
import { connectToDatabase } from "@/lib/mongoose";
import { Media } from "@/models/Media";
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
  const oids: mongoose.Types.ObjectId[] = [];
  for (const id of ids) {
    if (typeof id !== "string" || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid media id" }, { status: 400 });
    }
    oids.push(new mongoose.Types.ObjectId(id));
  }

  await connectToDatabase();
  const filter = {
    _id: { $in: oids },
    userId: new mongoose.Types.ObjectId(session.user.id),
    isDeleted: false,
  };
  const docs = await Media.find(filter).select("size").lean().exec();
  if (docs.length === 0) {
    return NextResponse.json({ error: "Items not found" }, { status: 404 });
  }

  const freed = docs.reduce((sum, d) => sum + d.size, 0);
  await Media.updateMany(filter, { $set: { isDeleted: true, deletedAt: new Date() } });
  await updateStorageUsed(session.user.id, -freed);

  return NextResponse.json({ trashed: docs.length, freed });
}