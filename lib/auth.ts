import "server-only";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { getMongoClient, getMongoDb } from "@/lib/mongodb";
import { storageLimitBytes } from "@/lib/config";

export const auth = betterAuth({
  baseURL: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  secret: process.env.AUTH_SECRET,
  database: mongodbAdapter(getMongoDb(), { client: getMongoClient() }),
  user: {
    additionalFields: {
      storageUsed: {
        type: "number",
        defaultValue: 0,
      },
      storageLimit: {
        type: "number",
        defaultValue: storageLimitBytes,
      },
    },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 100,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days
    updateAge: 60 * 60 * 24, // 1 day
  },
});