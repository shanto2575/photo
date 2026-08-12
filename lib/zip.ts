import "server-only";
import { createReadStream, createWriteStream, unlink } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import type { ReadableStream } from "node:stream/web";
import { pipeline } from "node:stream/promises";
import { ZipArchive } from "archiver";
import type { ArchiverError } from "archiver";
import { getSignedMediaUrl } from "@/lib/cloudinary";

export const MAX_ZIP_ITEMS = 500;

interface ZipEntry {
  publicId: string;
  type: "image" | "video";
  originalName: string;
}

function collisionSafeName(original: string, used: Map<string, number>): string {
  const dot = original.lastIndexOf(".");
  const base = dot > 0 ? original.slice(0, dot) : original;
  const ext = dot > 0 ? original.slice(dot) : "";
  const n = used.get(original) ?? 1;
  used.set(original, n + 1);
  return n === 1 ? original : `${base} (${n - 1})${ext}`;
}

/**
 * Streaming ZIP response: each asset is fetched from Cloudinary and piped
 * straight into the archive — never buffered whole in memory (PRD §22, §59).
 * Materialized to a temp file because archiver's backpressure can't drain
 * into the response stream before this handler returns.
 */
export async function createZipResponse(
  entries: ZipEntry[],
  zipName: string,
): Promise<Response> {
  if (entries.length > MAX_ZIP_ITEMS) {
    return Response.json(
      { error: `Too many items (max ${MAX_ZIP_ITEMS} per download)` },
      { status: 400 },
    );
  }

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
    for (const entry of entries) {
      const url = getSignedMediaUrl(entry.publicId, { resourceType: entry.type });
      const res = await fetch(url, { redirect: "follow", cache: "no-store" });
      if (!res.ok || !res.body) {
        throw new Error(`Failed to fetch asset ${entry.publicId} (HTTP ${res.status})`);
      }
      archive.append(
        Readable.fromWeb(res.body as unknown as ReadableStream<Uint8Array>),
        { name: collisionSafeName(entry.originalName, used) },
      );
    }
    await archive.finalize();
    await pipeline(archive, sink);
  } catch (err) {
    unlink(tmpPath, () => {});
    return Response.json(
      { error: err instanceof Error ? err.message : "Download failed" },
      { status: 502 },
    );
  }

  const stream = createReadStream(tmpPath);
  stream.on("end", () => unlink(tmpPath, () => {}));
  stream.on("error", () => unlink(tmpPath, () => {}));

  return new Response(Readable.toWeb(stream) as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${zipName}"`,
      "Cache-Control": "no-store",
    },
  });
}
