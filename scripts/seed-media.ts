import "./load-env";
import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { Media } from "../models/Media";
import { dbNameFromUri } from "../lib/db-name";

const TEST_USER = process.env.SEED_USER_ID ?? "6a7ab0f6ccc1cf530275f08b";
const PREFIX = `seed-${Date.now().toString(36)}`;

const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const m = line.match(/^([A-Z_]+)=([^\r\n]*)\r?$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2];
  }
}

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI not set");
  await mongoose.connect(uri, { dbName: dbNameFromUri(uri) });

  const now = Date.now();
  const base = {
    userId: new mongoose.Types.ObjectId(TEST_USER),
    url: "https://example.com/full.jpg",
    thumbnailUrl: "",
    publicId: "",
    resourceType: "image",
    width: 100,
    height: 80,
    duration: null,
    isFavorite: false,
    isDeleted: false,
    deletedAt: null,
  };

  // Idempotent seeds: clear any docs from previous runs first.
  await Media.deleteMany({ publicId: { $regex: "^seed-", $options: "i" } });

  const docs = [
    { ...base, type: "image", originalName: "vacation_sunset.jpg", format: "jpg", size: 1024 * 80, publicId: `${PREFIX}-sunset`, createdAt: new Date(now - 86400000 * 5) },
    { ...base, type: "image", originalName: "vacation_beach.png", format: "png", size: 1024 * 120, publicId: `${PREFIX}-beach`, createdAt: new Date(now - 86400000 * 4) },
    { ...base, type: "image", originalName: "vacation_beach.png", format: "png", size: 1024 * 90, publicId: `${PREFIX}-beach2`, createdAt: new Date(now - 86400000 * 3 - 9 * 3600000) },
    { ...base, type: "image", originalName: "receipt_scan.webp", format: "webp", size: 1024 * 40, publicId: `${PREFIX}-receipt`, createdAt: new Date(now - 86400000 * 3) },
    { ...base, type: "image", originalName: "family_photo.jpg", format: "jpg", size: 1024 * 200, publicId: `${PREFIX}-family`, isFavorite: true, createdAt: new Date(now - 86400000 * 2) },
    { ...base, type: "video", originalName: "birthday_clip.mp4", format: "mp4", size: 1024 * 1024 * 15, resourceType: "video", duration: 74, width: 1280, height: 720, publicId: `${PREFIX}-birthday`, createdAt: new Date(now - 86400000) },
    { ...base, type: "video", originalName: "old_clip.mov", format: "mov", size: 1024 * 1024 * 30, resourceType: "video", duration: 12, width: 1920, height: 1080, publicId: `${PREFIX}-old`, isFavorite: true, isDeleted: true, deletedAt: new Date(now - 40 * 24 * 3600000), createdAt: new Date(now - 86400000 * 8) },
  ];

  await Media.insertMany(docs);
  console.log("seeded", docs.length, "docs (prefix", PREFIX + ")");
  console.log(`PREFIX=${PREFIX}`);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});