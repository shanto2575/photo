import "./load-env";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import mongoose from "mongoose";
import { Media } from "../models/Media";
import { dbNameFromUri } from "../lib/db-name";

const TEST_USER = "6a7ab0f6ccc1cf530275f08b";
const PREFIX = `seed-trash-${Date.now().toString(36)}`;
const OUT = path.join(os.tmpdir(), "opencode", "trash-test-ids.json");

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI not set");
  await mongoose.connect(uri, { dbName: dbNameFromUri(uri) });

  const now = Date.now();
  const userId = new mongoose.Types.ObjectId(TEST_USER);
  // Idempotent seeds: clear any docs from previous runs first.
  await Media.deleteMany({ publicId: { $regex: "^seed-trash-", $options: "i" } });
  const base = {
    userId,
    type: "image" as const,
    url: "https://example.com/full.jpg",
    thumbnailUrl: "",
    resourceType: "image",
    width: 640,
    height: 480,
    duration: null as number | null,
    isFavorite: false,
    isDeleted: true,
  };
  const trashed = (name: string, size: number, deletedAt: Date, extra: Record<string, unknown> = {}) => ({
    ...base,
    originalName: name,
    format: name.split(".").pop() as string,
    size,
    publicId: `${PREFIX}-${name.replace(/\..+$/, "")}`,
    deletedAt,
    ...extra,
  });

  const docs = [
    // Active item — soft-deleted through the API during the test.
    { ...base, originalName: "active_doc.jpg", format: "jpg", size: 5 * 1024, publicId: `${PREFIX}-active`, isDeleted: false, deletedAt: null },
    // Pre-trashed items for list/restore/delete/empty coverage.
    trashed("trash_pic.png", 10 * 1024, new Date(now - 3600 * 1000)),
    trashed("trash_clip.mp4", 1024 * 1024, new Date(now - 2 * 3600 * 1000), { resourceType: "video", duration: 5, width: 1280, height: 720 }),
    trashed("keep_pic.jpg", 6 * 1024, new Date(now - 3 * 3600 * 1000)),
    // Expired (40 days) — must be purged by the retention sweep on trash fetch.
    trashed("expired_pic.jpg", 4 * 1024, new Date(now - 40 * 24 * 3600 * 1000)),
  ] as const;

  const inserted = await Media.insertMany(docs);
  const ids = inserted.map((d) => ({
    id: d._id.toString(),
    originalName: d.originalName,
  }));
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify({ prefix: PREFIX, ids }, null, 2));
  console.log(`seeded ${ids.length} docs -> ${OUT}`);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});