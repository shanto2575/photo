import "server-only";
import { ObjectId } from "mongodb";
import { getMongoDb } from "@/lib/mongodb";
import { storageLimitBytes } from "@/lib/config";
import type { UserRecord } from "@/types/user";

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