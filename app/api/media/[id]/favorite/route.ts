import { NextResponse } from "next/server";
import { requireSession } from "@/lib/api";
import { requireOwnedMedia } from "@/lib/permissions";
import { serializeMedia } from "@/lib/serialize";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await requireSession(request);
  if (!session.ok) return session.response;

  const { id } = await params;
  const owned = await requireOwnedMedia(session.user.id, id, { isDeleted: false });
  if (!owned.ok) return owned.response;
  const { doc } = owned;

  doc.isFavorite = !doc.isFavorite;
  await doc.save();

  return NextResponse.json({ media: serializeMedia(doc) });
}