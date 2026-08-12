import { NextResponse } from "next/server";
import { requireSession } from "@/lib/api";
import { requireAllOwnedMedia } from "@/lib/permissions";
import { createZipResponse, MAX_ZIP_ITEMS } from "@/lib/zip";

export async function POST(request: Request) {
  const session = await requireSession(request);
  if (!session.ok) return session.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const raw = (body as { ids?: unknown }).ids;
  if (!Array.isArray(raw) || raw.length === 0) {
    return NextResponse.json({ error: "No items selected" }, { status: 400 });
  }
  if (raw.length > MAX_ZIP_ITEMS) {
    return NextResponse.json(
      { error: `Too many items (max ${MAX_ZIP_ITEMS} per download)` },
      { status: 400 },
    );
  }

  // Every id must resolve to live media owned by this user (PRD §60).
  const owned = await requireAllOwnedMedia(session.user.id, raw as string[], {
    select: "publicId type originalName",
  });
  if (!owned.ok) return owned.response;

  const date = new Date().toISOString().slice(0, 10);
  return createZipResponse(owned.docs, `media-${date}.zip`);
}
