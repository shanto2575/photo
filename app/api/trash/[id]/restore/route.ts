import { NextResponse } from "next/server";
import { requireSession } from "@/lib/api";
import { updateOwnedMedia } from "@/lib/permissions";
import { serializeMedia } from "@/lib/serialize";
import { updateStorageUsed } from "@/lib/storage";

/** Restore a trashed item to the original gallery; storage is re-added. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await requireSession(request);
  if (!session.ok) return session.response;

  const { id } = await params;
  const owned = await updateOwnedMedia(
    session.user.id,
    id,
    { isDeleted: false, deletedAt: null },
    { isDeleted: true },
  );
  if (!owned.ok) return owned.response;
  const { doc } = owned;

  await updateStorageUsed(session.user.id, doc.size);

  return NextResponse.json({ restored: true, media: serializeMedia(doc) });
}