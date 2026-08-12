import "./load-env";
import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { v2 as cloudinary } from "cloudinary";
import { Media } from "../models/Media";
import { mediaFolder } from "../lib/cloudinary";
import { dbNameFromUri } from "../lib/db-name";

const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const m = line.match(/^([A-Z_]+)=([^\r\n]*)\r?$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2];
  }
}

const userId = process.env.SEED_USER_ID;
if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
  throw new Error("SEED_USER_ID (valid ObjectId) required");
}

const FOLDER = mediaFolder(userId);
const PREFIX = `seed-${Date.now().toString(36)}`;
const PNG_1PX =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI not set");
  await mongoose.connect(uri, { dbName: dbNameFromUri(uri) });

  const now = Date.now();

  const upload = async (publicId: string, dataUri: string) => {
    const res = await cloudinary.uploader.upload(dataUri, {
      folder: FOLDER,
      public_id: publicId,
      resource_type: "image",
      type: "authenticated",
    });
    return res;
  };

  try {
    const docs: Record<string, unknown>[] = [];
    const alpha = await upload(`${PREFIX}-alpha`, `data:image/png;base64,${PNG_1PX}`);
    const beta = await upload(`${PREFIX}-beta`, `data:image/png;base64,${PNG_1PX}`);
    docs.push(
      {
        userId: new mongoose.Types.ObjectId(userId),
        type: "image",
        originalName: "tiny.png",
        resourceType: "image",
        format: "png",
        size: alpha.bytes,
        publicId: alpha.public_id,
        url: alpha.secure_url,
        thumbnailUrl: "",
        width: alpha.width,
        height: alpha.height,
        isFavorite: false,
        isDeleted: false,
        deletedAt: null,
        createdAt: new Date(now - 86400000 * 2),
      },
      {
        userId: new mongoose.Types.ObjectId(userId),
        type: "image",
        originalName: "tiny.png",
        resourceType: "image",
        format: "png",
        size: beta.bytes,
        publicId: beta.public_id,
        url: beta.secure_url,
        thumbnailUrl: "",
        width: beta.width,
        height: beta.height,
        isFavorite: false,
        isDeleted: false,
        deletedAt: null,
        createdAt: new Date(now - 86400000),
      },
    );

    let videoDoc: Record<string, unknown> | null = null;
    try {
      const vid = await cloudinary.uploader.upload(
        "https://res.cloudinary.com/demo/video/upload/dog.mp4",
        {
          folder: FOLDER,
          public_id: `${PREFIX}-dog`,
          resource_type: "video",
          type: "authenticated",
        },
      );
      videoDoc = {
        userId: new mongoose.Types.ObjectId(userId),
        type: "video",
        originalName: "dog.mp4",
        resourceType: "video",
        format: "mp4",
        size: vid.bytes,
        publicId: vid.public_id,
        url: vid.secure_url,
        thumbnailUrl: "",
        width: vid.width ?? null,
        height: vid.height ?? null,
        duration: vid.duration ?? null,
        isFavorite: false,
        isDeleted: false,
        deletedAt: null,
        createdAt: new Date(now - 3600000),
      };
      docs.push(videoDoc);
    } catch {
      console.log("video upload skipped (demo asset unavailable)");
    }

    await Media.insertMany(docs);
    const inserted = await Media.find({
      userId: new mongoose.Types.ObjectId(userId),
      isDeleted: false,
    })
      .lean()
      .exec();
    console.log(
      JSON.stringify({
        ok: true,
        count: inserted.length,
        ids: inserted.map((d) => d._id.toString()),
      }),
    );
  } catch (err) {
    console.error("SEED_REAL_FAIL", err);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
}

void main();
