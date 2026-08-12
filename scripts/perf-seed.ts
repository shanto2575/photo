import "./load-env";
import mongoose from "mongoose";
import { Media } from "../models/Media";
import { dbNameFromUri } from "../lib/db-name";

const TEST_USER = "6a7ab0f6ccc1cf530275f08b";
const PREFIX = `perf-${Date.now().toString(36)}`;
const COUNT = 1000;

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI not set");
  await mongoose.connect(uri, { dbName: dbNameFromUri(uri) });

  await Media.deleteMany({ publicId: { $regex: "^perf-", $options: "i" } });

  const userId = new mongoose.Types.ObjectId(TEST_USER);
  const docs = Array.from({ length: COUNT }, (_, i) => ({
    userId,
    type: "image" as const,
    originalName: `perf_${String(i).padStart(4, "0")}.jpg`,
    url: "https://example.com/perf.jpg",
    thumbnailUrl: "",
    publicId: `${PREFIX}-${String(i).padStart(4, "0")}`,
    resourceType: "image",
    format: "jpg",
    size: 1024 * 50,
    width: 800,
    height: 600,
    duration: null,
    isFavorite: i % 10 === 0,
    isDeleted: false,
    deletedAt: null,
    createdAt: new Date(Date.now() - (COUNT - i) * 60000),
  }));

  await Media.insertMany(docs);
  console.log(`seeded ${COUNT} docs (prefix ${PREFIX})`);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});