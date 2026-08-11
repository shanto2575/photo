import "./load-env";
import mongoose from "mongoose";
import { Media } from "../models/Media";
import { getMongoDb, getMongoClient } from "../lib/mongodb";

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI not set");
  await mongoose.connect(uri);
  const res = await Media.deleteMany({
    userId: new mongoose.Types.ObjectId("6a7ab0f6ccc1cf530275f08b"),
    publicId: /^seed-/,
  });
  console.log("deleted", res.deletedCount, "seed docs");
  await getMongoDb()
    .collection("user")
    .updateOne(
      { _id: "6a7ab0f6ccc1cf530275f08b" as never },
      { $set: { storageUsed: 0 } },
    );
  console.log("storageUsed reset to 0");
  await mongoose.disconnect();
  await getMongoClient().close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});