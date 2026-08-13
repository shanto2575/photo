import "./load-env";
import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { Media } from "../models/Media";
import { dbNameFromUri } from "../lib/db-name";

const TEST_USER = process.env.SEED_USER_ID ?? "6a7ab0f6ccc1cf530275f08b";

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
  const uid = new mongoose.Types.ObjectId(TEST_USER);
  const docs = await Media.find({ userId: uid })
    .select("publicId originalName isDeleted")
    .lean();
  console.log("remaining media docs for test user:", docs.length);
  for (const d of docs) {
    console.log(" -", d.publicId, "| deleted:", d.isDeleted);
  }
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
