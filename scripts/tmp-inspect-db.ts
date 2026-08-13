import "./load-env";
import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { dbNameFromUri } from "../lib/db-name";

const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const m = line.match(/^([A-Z_]+)=([^\r\n]*)\r?$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2];
  }
}

// Expire the NEWEST session for the test user (the one the client just created).
async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI not set");
  await mongoose.connect(uri, { dbName: dbNameFromUri(uri) });
  const db = mongoose.connection.db!;

  const last = await db
    .collection("session")
    .find({ userId: new mongoose.Types.ObjectId("6a7ab0f6ccc1cf530275f08b") })
    .sort({ expiresAt: -1 })
    .limit(1)
    .toArray();
  if (last.length === 0) {
    console.log("no sessions found");
  } else {
    const sid = last[0]._id;
    await db.collection("session").updateOne(
      { _id: sid },
      { $set: { expiresAt: new Date(Date.now() - 1000) } },
    );
    console.log("expired newest session:", String(sid));
  }
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});