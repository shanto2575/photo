import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireSession } from "@/lib/api";
import { connectToDatabase } from "@/lib/mongoose";
import { Media } from "@/models/Media";
import { serializeMedia } from "@/lib/serialize";
import { parseMediaQuery } from "@/lib/media-query";

/** Favorites list — same shape/params as `GET /api/media`, scoped to favorites (PRD §53). */
export async function GET(request: Request) {
  const session = await requireSession(request);
  if (!session.ok) return session.response;

  const url = new URL(request.url);
  const { filter, sort, page, limit } = parseMediaQuery(url, session.user.id, {
    isDeleted: false,
    isFavorite: true,
  });

  await connectToDatabase();

  // Lightweight mode: every favorite _id for "Select All" on the favorites page.
  if (url.searchParams.get("select") === "ids") {
    if (url.searchParams.get("page") || url.searchParams.get("limit")) {
      return NextResponse.json({ error: "select=ids ignores page/limit" }, { status: 400 });
    }
    const ids: string[] = [];
    for (let p = 0; p < 20; p += 1) {
      const batch = (await Media.find(filter)
        .select("_id")
        .sort(sort)
        .skip(p * 1000)
        .limit(1000)
        .lean()
        .exec()) as { _id: mongoose.Types.ObjectId }[];
      ids.push(...batch.map((d) => d._id.toString()));
      if (batch.length < 1000) break;
    }
    return NextResponse.json(
      { ids, total: ids.length },
      { headers: { "Cache-Control": "no-store" } }, // private, always-fresh (Phase 14)
    );
  }

  const [docs, total] = await Promise.all([
    Media.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean()
      .exec(),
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
