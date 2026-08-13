import "./load-env";
import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { v2 as cloudinary } from "cloudinary";
import { Media } from "../models/Media";
import { dbNameFromUri } from "../lib/db-name";

const TEST_USER = process.env.SEED_USER_ID ?? "6a7ab0f6ccc1cf530275f08b";
const FOLDER = `media-vault/${TEST_USER}`;

const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const m = line.match(/^([A-Z_]+)=([^\r\n]*)\r?$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2];
  }
}

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI not set");
  await mongoose.connect(uri, { dbName: dbNameFromUri(uri) });

  const registered = new Set(
    (await Media.find({ userId: new mongoose.Types.ObjectId(TEST_USER) })
      .select("publicId")
      .lean()) as unknown as string[],
  );

  let destroyed = 0;
  let skipped = 0;
  let next: string | undefined;
  for (;;) {
    const page = (await cloudinary.api.resources({
      type: "authenticated",
      prefix: `${FOLDER}/`,
      max_results: 500,
      next_cursor: next,
    })) as { resources: { public_id: string; resource_type: string }[]; next_cursor?: string };
    for (const r of page.resources) {
      const normalized = r.public_id.replace(/\/+$/, "");
      if (registered.has(normalized)) {
        skipped += 1;
        continue;
      }
      await cloudinary.uploader.destroy(normalized, { resource_type: r.resource_type });
      destroyed += 1;
    }
    if (!page.next_cursor) break;
    next = page.next_cursor;
  }

  console.log(`checked folder ${FOLDER}: destroyed ${destroyed} orphans, skipped ${skipped} registered`);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
