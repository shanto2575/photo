import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireSession } from "@/lib/api";
import { connectToDatabase } from "@/lib/mongoose";
import { Media, type MediaDoc } from "@/models/Media";
import { serializeMedia } from "@/lib/serialize";
import { parseMediaQuery } from "@/lib/media-query";
import { permanentlyDeleteMedia } from "@/lib/purge-media";
import { config } from "@/lib/config";

/** Trash listing — paginated, same query shape as GET /api/media (isDeleted: true). */
export async function GET(request: Request) {
  const session = await requireSession(request);
  if (!session.ok) return session.response;
  const userId = session.user.id;

  await connectToDatabase();
  const userOid = new mongoose.Types.ObjectId(userId);

  // Opportunistic retention enforcement — no cron in MVP (PRD §37).
  const cutoff = new Date(Date.now() - config.trashRetentionDays * 24 * 3600 * 1000);
  const expired = (await Media.find({
    userId: userOid,
    isDeleted: true,
    deletedAt: { $lt: cutoff },
  })
    .lean()
    .exec()) as MediaDoc[];
  if (expired.length > 0) {
    await permanentlyDeleteMedia(expired);
  }

  const url = new URL(request.url);
  const { filter, sort, page, limit } = parseMediaQuery(url, userId, { isDeleted: true });

  const [docs, total] = await Promise.all([
    Media.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean()
      .exec() as Promise<MediaDoc[]>,
    Media.countDocuments(filter),
  ]);

  return NextResponse.json(
    {
      items: docs.map((doc) => serializeMedia(doc)),
      total,
      page,
      limit,
      hasMore: page * limit < total,
    },
    { headers: { "Cache-Control": "no-store" } }, // private, always-fresh (Phase 14)
  );
}