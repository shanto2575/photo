import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireSession } from "@/lib/api";
import { connectToDatabase } from "@/lib/mongoose";
import { fetchResource, mediaFolder } from "@/lib/cloudinary";
import { Media, type MediaDoc } from "@/models/Media";
import { updateStorageUsed } from "@/lib/storage";
import { serializeMedia } from "@/lib/serialize";
import type { MediaSort } from "@/types/media";

export async function POST(request: Request) {
  const session = await requireSession(request);
  if (!session.ok) return session.response;
  const userId = session.user.id;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const { publicId, type } = (body ?? {}) as { publicId?: unknown; type?: unknown };
  if (typeof publicId !== "string" || !publicId) {
    return NextResponse.json({ error: "publicId is required" }, { status: 400 });
  }
  if (type !== "image" && type !== "video") {
    return NextResponse.json({ error: "type must be image or video" }, { status: 400 });
  }

  // Defense-in-depth: the folder prefix must match THIS user (PRD §77.7).
  if (!publicId.startsWith(`${mediaFolder(userId)}/`)) {
    return NextResponse.json({ error: "publicId folder mismatch" }, { status: 403 });
  }

  let info;
  try {
    info = await fetchResource(publicId, type);
  } catch {
    return NextResponse.json({ error: "Asset not found in Cloudinary" }, { status: 404 });
  }
  if (info.type !== "authenticated") {
    return NextResponse.json({ error: "Asset must be authenticated" }, { status: 403 });
  }

  await connectToDatabase();

  const existing = await Media.findOne({ publicId });
  if (existing) {
    return NextResponse.json(
      { error: "Asset already registered", media: serializeMedia(existing) },
      { status: 409 },
    );
  }

  const doc = await Media.create({
    userId: new mongoose.Types.ObjectId(userId),
    type,
    originalName: publicId.split("/").pop() ?? publicId,
    url: info.secureUrl,
    thumbnailUrl: "",
    publicId,
    resourceType: info.resourceType,
    format: info.format,
    size: info.bytes,
    width: info.width ?? 0,
    height: info.height ?? 0,
    duration: type === "video" ? info.duration : null,
    isFavorite: false,
    isDeleted: false,
    deletedAt: null,
  } satisfies Omit<MediaDoc, "_id" | "createdAt" | "updatedAt">);

  await updateStorageUsed(userId, info.bytes);

  return NextResponse.json({ media: serializeMedia(doc) }, { status: 201 });
}

const SORT_MAP: Record<MediaSort, Record<string, 1 | -1>> = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  "name-asc": { originalName: 1 },
  "name-desc": { originalName: -1 },
  "size-desc": { size: -1 },
  "size-asc": { size: 1 },
};

function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(request: Request) {
  const session = await requireSession(request);
  if (!session.ok) return session.response;
  const userId = session.user.id;

  const url = new URL(request.url);
  const params = url.searchParams;

  const page = Math.max(1, Number(params.get("page") ?? 1) || 1);
  const limit = Math.min(100, Math.max(1, Number(params.get("limit") ?? 40) || 40));
  const sortParam = params.get("sort");
  const sort: MediaSort =
    sortParam && sortParam in SORT_MAP ? (sortParam as MediaSort) : "newest";

  const filter: Record<string, unknown> = {
    userId: new mongoose.Types.ObjectId(userId),
    isDeleted: false,
  };

  const type = params.get("type");
  if (type === "image" || type === "video") filter.type = type;

  const format = params.get("format");
  if (format) filter.format = format.toLowerCase();

  if (params.get("favorite") === "true" || params.get("favorite") === "1") {
    filter.isFavorite = true;
  }

  const dateFrom = params.get("dateFrom");
  if (dateFrom && !Number.isNaN(Date.parse(dateFrom))) {
    filter.createdAt = { ...(filter.createdAt as object | undefined), $gte: new Date(dateFrom) };
  }
  const dateTo = params.get("dateTo");
  if (dateTo && !Number.isNaN(Date.parse(dateTo))) {
    filter.createdAt = { ...(filter.createdAt as object | undefined), $lte: new Date(dateTo) };
  }

  const search = params.get("search");
  if (search) {
    filter.originalName = { $regex: escapeRegex(search), $options: "i" };
  }

  await connectToDatabase();

  // Lightweight mode: return every _id of the current filter for "Select All".
  // Bounded loop (cap 20 pages × 1000) to keep memory sane on huge libraries.
  if (params.get("select") === "ids") {
    if (params.get("page") || params.get("limit")) {
      return NextResponse.json({ error: "select=ids ignores page/limit" }, { status: 400 });
    }
    const ids: string[] = [];
    for (let p = 0; p < 20; p += 1) {
      const batch = (await Media.find(filter)
        .select("_id")
        .sort(SORT_MAP[sort])
        .skip(p * 1000)
        .limit(1000)
        .lean()
        .exec()) as { _id: mongoose.Types.ObjectId }[];
      ids.push(...batch.map((d) => d._id.toString()));
      if (batch.length < 1000) break;
    }
    return NextResponse.json({ ids, total: ids.length });
  }

  const [docs, total] = await Promise.all([
    Media.find(filter)
      .sort(SORT_MAP[sort])
      .skip((page - 1) * limit)
      .limit(limit)
      .lean()
      .exec() as Promise<MediaDoc[]>,
    Media.countDocuments(filter),
  ]);

  return NextResponse.json({
    items: docs.map((doc) => serializeMedia(doc)),
    total,
    page,
    limit,
    hasMore: page * limit < total,
  });
}