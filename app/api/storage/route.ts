import { NextResponse } from "next/server";
import { requireSession } from "@/lib/api";
import { getStorageOverview } from "@/lib/storage";

/** Storage usage: live per-type byte sums + the user's limit (PRD §38, §53). */
export async function GET(request: Request) {
  const session = await requireSession(request);
  if (!session.ok) return session.response;

  const overview = await getStorageOverview(session.user.id);
  // Private, always-fresh data: never cache (Phase 14).
  return NextResponse.json(overview, { headers: { "Cache-Control": "no-store" } });
}