import "server-only";
import { NextResponse } from "next/server";
import mongoose, { type HydratedDocument } from "mongoose";
import { connectToDatabase } from "@/lib/mongoose";
import { Media, type MediaDoc } from "@/models/Media";

/**
 * Shared ownership enforcement (PRD §47, §48, §60).
 * Every helper is scoped by `userId` and responds without leaking resource
 * existence: invalid ids → 400, absent/foreign docs → 404 (never 403 for a
 * single item), mixed bulk selections → 403 "Some items are unavailable".
 */

const NOT_FOUND = NextResponse.json({ error: "Not found" }, { status: 404 });
const INVALID_ID = NextResponse.json({ error: "Invalid id" }, { status: 400 });
const SOME_UNAVAILABLE = NextResponse.json(
  { error: "Some items are unavailable" },
  { status: 403 },
);

export function isValidId(id: string): boolean {
  return mongoose.Types.ObjectId.isValid(id);
}

function userIdFilter(userId: string): Record<string, unknown> {
  return { userId: new mongoose.Types.ObjectId(userId) };
}

function idFilter(id: string): Record<string, unknown> {
  return { _id: new mongoose.Types.ObjectId(id) };
}

type OwnedResult<T> = { ok: true; doc: T } | { ok: false; response: NextResponse };

/** Read single media owned by the user (404 on absent/foreign, no leak). */
export async function requireOwnedMedia(
  userId: string,
  mediaId: string,
  opts: { isDeleted?: boolean } = {},
): Promise<OwnedResult<HydratedDocument<MediaDoc>>> {
  if (!isValidId(mediaId)) return { ok: false, response: INVALID_ID };
  await connectToDatabase();
  const filter: Record<string, unknown> = {
    ...userIdFilter(userId),
    ...idFilter(mediaId),
  };
  if (opts.isDeleted !== undefined) filter.isDeleted = opts.isDeleted;
  const doc = await Media.findOne(filter);
  if (!doc) return { ok: false, response: NOT_FOUND };
  return { ok: true, doc };
}

/**
 * Atomic read-modify-write on a single owned media item: filter scoped by
 * userId (+ optional isDeleted), applied via findOneAndUpdate with `new: true`.
 * Used wherever two concurrent calls must not double-apply (soft delete →
 * storage decrement, restore → storage re-add).
 */
export async function updateOwnedMedia(
  userId: string,
  mediaId: string,
  update: Record<string, unknown>,
  opts: { isDeleted?: boolean } = {},
): Promise<OwnedResult<HydratedDocument<MediaDoc>>> {
  if (!isValidId(mediaId)) return { ok: false, response: INVALID_ID };
  await connectToDatabase();
  const filter: Record<string, unknown> = {
    ...userIdFilter(userId),
    ...idFilter(mediaId),
  };
  if (opts.isDeleted !== undefined) filter.isDeleted = opts.isDeleted;
  const doc = await Media.findOneAndUpdate(filter, { $set: update }, { new: true });
  if (!doc) return { ok: false, response: NOT_FOUND };
  return { ok: true, doc };
}

/**
 * Bulk ownership check: EVERY id must resolve to live media owned by the
 * user, otherwise the whole request is rejected (PRD §60 — never process a
 * mixed selection). Returns the verified docs so callers avoid re-querying.
 */
export async function requireAllOwnedMedia(
  userId: string,
  ids: string[],
  opts: { select?: string } = {},
): Promise<{ ok: true; docs: MediaDoc[] } | { ok: false; response: NextResponse }> {
  const oids: mongoose.Types.ObjectId[] = [];
  for (const id of ids) {
    if (!isValidId(id)) return { ok: false, response: INVALID_ID };
    oids.push(new mongoose.Types.ObjectId(id));
  }
  if (oids.length === 0) {
    return { ok: false, response: NextResponse.json({ error: "No items selected" }, { status: 400 }) };
  }

  await connectToDatabase();
  const docs = await Media.find({
    ...userIdFilter(userId),
    _id: { $in: oids },
    isDeleted: false,
  })
    .select(opts.select ?? "size")
    .lean()
    .exec();
  if (docs.length !== oids.length) return { ok: false, response: SOME_UNAVAILABLE };
  return { ok: true, docs: docs as MediaDoc[] };
}