import { NextResponse } from "next/server";
import { requireSession } from "@/lib/api";
import { requireOwnedMedia } from "@/lib/permissions";
import { permanentlyDeleteMedia } from "@/lib/purge-media";

/** Permanent delete: Cloudinary asset + DB record + album references (PRD §36). */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await requireSession(request);
  if (!session.ok) return session.response;

  const { id } = await params;
  const owned = await requireOwnedMedia(session.user.id, id, { isDeleted: true });
  if (!owned.ok) return owned.response;
  const { doc } = owned;

  await permanentlyDeleteMedia([doc]);

  return NextResponse.json({ deleted: true });
}