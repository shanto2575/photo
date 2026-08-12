import { NextResponse } from "next/server";
import { requireSession } from "@/lib/api";
import { updateOwnedMedia } from "@/lib/permissions";
import { updateStorageUsed } from "@/lib/storage";

/** Soft delete → trash (PRD §53). Storage is freed; restore re-adds it (Phase 11). */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await requireSession(request);
  if (!session.ok) return session.response;

  const { id } = await params;
  const owned = await updateOwnedMedia(
    session.user.id,
    id,
    { isDeleted: true, deletedAt: new Date() },
    { isDeleted: false },
  );
  if (!owned.ok) return owned.response;
  const { doc } = owned;

  await updateStorageUsed(session.user.id, -doc.size);

  return NextResponse.json({ deleted: true });
}