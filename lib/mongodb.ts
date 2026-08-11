import "server-only";
import { MongoClient, type Db } from "mongodb";

declare global {
  var __mediaVaultMongo: { client: MongoClient; db: Db } | undefined;
}

const uri = process.env.MONGODB_URI as string;
if (!uri) {
  throw new Error("MONGODB_URI is not set. Add it to .env.local (see .env.example).");
}

function connect() {
  const dbName = (() => {
    try {
      return new URL(uri).pathname.replace(/^\//, "") || "mediavault";
    } catch {
      return "mediavault";
    }
  })();

  const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 5000,
  });
  const db = client.db(dbName);
  return { client, db };
}

export function getMongoClient(): MongoClient {
  if (!globalThis.__mediaVaultMongo) {
    globalThis.__mediaVaultMongo = connect();
  }
  return globalThis.__mediaVaultMongo.client;
}

export function getMongoDb(): Db {
  if (!globalThis.__mediaVaultMongo) {
    globalThis.__mediaVaultMongo = connect();
  }
  return globalThis.__mediaVaultMongo.db;
}