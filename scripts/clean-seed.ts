import "./load-env";
import mongoose from "mongoose";
import { ObjectId } from "mongodb";
import { Media } from "../models/Media";
import { getMongoDb, getMongoClient } from "../lib/mongodb";
import { dbNameFromUri } from "../lib/db-name";

const TEST_USER = "6a7ab0f6ccc1cf530275f08b";

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI not set");
  // Same database as the app (auth + mongoose must not split).
  await mongoose.connect(uri, { dbName: dbNameFromUri(uri) });
  const res = await Media.deleteMany({
    userId: new mongoose.Types.ObjectId(TEST_USER),
    publicId: /^seed-/,
  });
  console.log("deleted", res.deletedCount, "seed docs");
  // Better Auth stores user `_id` as ObjectId — a string match silently no-ops.
  const upd = await getMongoDb()
    .collection("user")
    .updateOne(
      { _id: new ObjectId(TEST_USER) },
      { $set: { storageUsed: 0 } },
    );
  console.log("storageUsed reset (matched", upd.matchedCount + ")");
  await mongoose.disconnect();
  await getMongoClient().close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});