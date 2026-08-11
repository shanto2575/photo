import { createReadStream, createWriteStream, unlink } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import type { ReadableStream } from "node:stream/web";
import { pipeline } from "node:stream/promises";
import { ZipArchive } from "archiver";
import type { ArchiverError } from "archiver";
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireSession } from "@/lib/api";
import { connectToDatabase } from "@/lib/mongoose";
import { Media } from "@/models/Media";
import { getSignedMediaUrl } from "@/lib/cloudinary";

const MAX_ZIP_ITEMS = 500;

function collisionSafeName(
  original: string,
  used: Map<string, number>,
): string {
  const dot = original.lastIndexOf(".");
  const base = dot > 0 ? original.slice(0, dot) : original;
  const ext = dot > 0 ? original.slice(dot) : "";
  const n = used.get(original) ?? 1;
  used.set(original, n + 1);
  return n === 1 ? original : `${base} (${n - 1})${ext}`;
}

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

  const ids: mongoose.Types.ObjectId[] = [];
  for (const id of raw) {
    if (typeof id !== "string" || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid media id" }, { status: 400 });
    }
    ids.push(new mongoose.Types.ObjectId(id));
  }

  await connectToDatabase();
  const docs = await Media.find({
    _id: { $in: ids },
    userId: new mongoose.Types.ObjectId(session.user.id),
    isDeleted: false,
  })
    .lean()
    .exec();

  // Every requested ID must resolve to this user's media (never trust client URLs).
  if (docs.length !== ids.length) {
    const found = new Set(docs.map((d) => d._id.toString()));
    const missing = ids.filter((id) => !found.has(id.toString())).map((id) => id.toString());
    return NextResponse.json(
      { error: "Some items are unavailable", missing },
      { status: 403 },
    );
  }

  // Materialize the zip to a temp file: archiver's backpressure can't drain
  // into the response stream until this handler returns, so an in-memory pipe
  // would deadlock on anything larger than the stream buffer.
  const tmpPath = join(tmpdir(), `media-dl-${crypto.randomUUID()}.zip`);
  const used = new Map<string, number>();
  const archive = new ZipArchive({ zlib: { level: 6 } });

  try {
    archive.on("warning" as "error", () => {});
    archive.on("error", (err: ArchiverError) => {
      throw err;
    });
    const sink = createWriteStream(tmpPath);
    archive.pipe(sink);
    for (const doc of docs) {
      const url = getSignedMediaUrl(doc.publicId, { resourceType: doc.type });
      const res = await fetch(url, { redirect: "follow", cache: "no-store" });
      if (!res.ok || !res.body) {
        throw new Error(`Failed to fetch asset ${doc.publicId} (HTTP ${res.status})`);
      }
      archive.append(
        Readable.fromWeb(res.body as unknown as ReadableStream<Uint8Array>),
        { name: collisionSafeName(doc.originalName, used) },
      );
    }
    await archive.finalize();
    await pipeline(archive, sink);
  } catch (err) {
    unlink(tmpPath, () => {});
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Download failed" },
      { status: 502 },
    );
  }

  const stream = createReadStream(tmpPath);
  stream.on("end", () => unlink(tmpPath, () => {}));
  stream.on("error", () => unlink(tmpPath, () => {}));

  const date = new Date().toISOString().slice(0, 10);
  return new Response(Readable.toWeb(stream) as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="media-${date}.zip"`,
      "Cache-Control": "no-store",
    },
  });
}