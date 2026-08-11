import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireSession } from "@/lib/api";
import { connectToDatabase } from "@/lib/mongoose";
import { Media } from "@/models/Media";
import { getSignedMediaUrl } from "@/lib/cloudinary";

/**
 * Single-file download: ownership check → stream the authenticated original
 * with Content-Disposition preserving the original filename (RFC 5987).
 */
export async function GET(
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
  const doc = await Media.findOne({
    _id: new mongoose.Types.ObjectId(id),
    userId: new mongoose.Types.ObjectId(session.user.id),
    isDeleted: false,
  }).lean();
  if (!doc) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const url = getSignedMediaUrl(doc.publicId, { resourceType: doc.type });
  const upstream = await fetch(url, { redirect: "follow", cache: "no-store" });
  if (!upstream.ok || !upstream.body) {
    return NextResponse.json(
      { error: `Failed to fetch asset (HTTP ${upstream.status})` },
      { status: 502 },
    );
  }

  const asciiFallback = doc.originalName.replace(/[^\x20-\x7E]/g, "_");
  return new Response(upstream.body, {
    headers: {
      "Content-Type": upstream.headers.get("content-type") ?? "application/octet-stream",
      "Content-Length": upstream.headers.get("content-length") ?? "0",
      "Content-Disposition": `attachment; filename="${encodeURIComponent(asciiFallback)}"; filename*=UTF-8''${encodeURIComponent(doc.originalName)}`,
      "Cache-Control": "no-store",
    },
  });
}