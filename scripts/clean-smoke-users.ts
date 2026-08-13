import "./load-env";
import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { Media } from "../models/Media";
import { dbNameFromUri } from "../lib/db-name";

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
  const db = mongoose.connection.db!;
  const users = db.collection("user");
  const sessions = db.collection("session");
  const accounts = db.collection("account");

  const smokeUsers = await users
    .find({ email: /^smoke-.*@mediavault\.dev$/ })
    .project({ _id: 1, email: 1 })
    .toArray();
  console.log("smoke users found:", smokeUsers.length);
  for (const u of smokeUsers) {
    const uid = u._id as mongoose.Types.ObjectId;
    const mediaDocs = await Media.find({ userId: uid }).select("publicId type").lean();
    console.log(" -", u.email, "| media docs:", mediaDocs.length);
    for (const m of mediaDocs) {
      await Media.deleteOne({ _id: m._id });
    }
    await users.deleteOne({ _id: uid });
    await sessions.deleteMany({ userId: uid });
    await accounts.deleteMany({ userId: uid });
    console.log("   removed user + sessions + accounts + media rows");
  }
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});