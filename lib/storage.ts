import "server-only";
import { ObjectId } from "mongodb";
import mongoose from "mongoose";
import { getMongoDb } from "@/lib/mongodb";
import { connectToDatabase } from "@/lib/mongoose";
import { storageLimitBytes } from "@/lib/config";
import { Media } from "@/models/Media";
import type { UserRecord } from "@/types/user";
import type { StorageInfo } from "@/types/user";

function userIdFilter(userId: string): { _id: ObjectId } {
  // Better Auth's mongodbAdapter stores user `_id` as ObjectId (verified).
  return { _id: new ObjectId(userId) };
}

/**
 * Atomic per-user storage accounting on the Better Auth `user` collection.
 * PRD: bidirectional — upload/permanent-delete and restore/trash both adjust.
 */
export async function updateStorageUsed(userId: string, delta: number): Promise<void> {
  await getMongoDb()
    .collection<UserRecord>("user")
    .updateOne(userIdFilter(userId), { $inc: { storageUsed: delta } });
}

/** Resolves the current user storage record, defaulting missing fields. */
export async function getUserStorage(userId: string): Promise<{
  storageUsed: number;
  storageLimit: number;
}> {
  const doc = await getMongoDb().collection<UserRecord>("user").findOne(userIdFilter(userId));
  return {
    storageUsed: doc?.storageUsed ?? 0,
    storageLimit: doc?.storageLimit ?? storageLimitBytes,
  };
}

/**
 * Storage overview: live `Media.size` sums per type where `!isDeleted`
 * (source of truth — self-heals any drift in the counter) plus the user's
 * limit. Single implementation shared by `GET /api/storage` and the
 * dashboard server component.
 */
export async function getStorageOverview(userId: string): Promise<StorageInfo> {
  await connectToDatabase();
  const oid = new mongoose.Types.ObjectId(userId);
  const rows = (await Media.aggregate<{ _id: string; total: number }>([
    { $match: { userId: oid, isDeleted: false } },
    { $group: { _id: "$type", total: { $sum: "$size" } } },
  ]).exec()) as { _id: string; total: number }[];

  const images = rows.find((r) => r._id === "image")?.total ?? 0;
  const videos = rows.find((r) => r._id === "video")?.total ?? 0;
  const used = images + videos;

  const { storageLimit } = await getUserStorage(userId);
  const percent = storageLimit > 0 ? Math.min(100, Math.round((used / storageLimit) * 100)) : 0;

  return { used, limit: storageLimit, percent, images, videos };
}