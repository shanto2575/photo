import "./load-env";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import mongoose from "mongoose";
import { ObjectId } from "mongodb";
import { Media } from "../models/Media";
import { getMongoDb, getMongoClient } from "../lib/mongodb";
import { dbNameFromUri } from "../lib/db-name";

const TEST_USER = "6a7ab0f6ccc1cf530275f08b";
const OUT = path.join(os.tmpdir(), "opencode", "trash-test-ids.json");

async function main() {
  if (!fs.existsSync(OUT)) {
    console.log("no test ids file; nothing to clean");
    return;
  }
  const { prefix, ids } = JSON.parse(fs.readFileSync(OUT, "utf8")) as {
    prefix: string;
    ids: { id: string; originalName: string }[];
  };

  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI not set");
  await mongoose.connect(uri, { dbName: dbNameFromUri(uri) });

  const mediaIds = ids.map((i) => new mongoose.Types.ObjectId(i.id));
  const res = await Media.deleteMany({ _id: { $in: mediaIds } });
  // Also catch anything the test left with the prefix (e.g. retention-purged).
  const stray = await Media.deleteMany({
    userId: new mongoose.Types.ObjectId(TEST_USER),
    publicId: new RegExp(`^${prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`),
  });
  console.log("deleted", res.deletedCount, "+", stray.deletedCount, "stray seed docs");

  const db = getMongoDb();
  await db
    .collection("user")
    .updateOne({ _id: new ObjectId(TEST_USER) }, { $set: { storageUsed: 0 } });
  console.log("storageUsed reset to 0");

  const foreign = await db.collection("user").deleteMany({ email: "foreign@trash.test" });
  console.log("deleted", foreign.deletedCount, "foreign test user");

  fs.rmSync(OUT, { force: true });
  await mongoose.disconnect();
  await getMongoClient().close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});