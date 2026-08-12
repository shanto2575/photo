import { NextResponse } from "next/server";
import { requireSession } from "@/lib/api";
import { requireOwnedMedia } from "@/lib/permissions";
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
  const owned = await requireOwnedMedia(session.user.id, id, { isDeleted: false });
  if (!owned.ok) return owned.response;
  const { doc } = owned;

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