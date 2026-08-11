import "server-only";
import mongoose from "mongoose";

declare global {
  var __mediaVaultMongoose: typeof mongoose | undefined;
}

export async function connectToDatabase(): Promise<typeof mongoose> {
  if (globalThis.__mediaVaultMongoose) return globalThis.__mediaVaultMongoose;

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is not set. Add it to .env.local (see .env.example).");
  }

  globalThis.__mediaVaultMongoose = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  });

  return globalThis.__mediaVaultMongoose;
}