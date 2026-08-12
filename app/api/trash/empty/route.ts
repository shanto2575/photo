import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireSession } from "@/lib/api";
import { connectToDatabase } from "@/lib/mongoose";
import { Media, type MediaDoc } from "@/models/Media";
import { permanentlyDeleteMedia } from "@/lib/purge-media";

/** Empty trash: permanently delete every trashed item of the user (PRD §34). */
export async function POST(request: Request) {
  const session = await requireSession(request);
  if (!session.ok) return session.response;
  const userId = session.user.id;

  await connectToDatabase();
  const docs = (await Media.find({
    userId: new mongoose.Types.ObjectId(userId),
    isDeleted: true,
  })
    .lean()
    .exec()) as MediaDoc[];

  if (docs.length === 0) {
    return NextResponse.json({ deleted: 0, destroyed: 0 });
  }

  const { destroyed } = await permanentlyDeleteMedia(docs);

  return NextResponse.json({ deleted: docs.length, destroyed });
}