/** User record as stored by Better Auth (user collection) with MediaVault extras. */
export interface UserRecord {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  storageUsed: number;
  storageLimit: number;
  createdAt: string;
  updatedAt: string;
}

/** Client-safe storage overview (`GET /api/storage`). `used` is derived from
 * live `Media.size` sums (PRD §38); `limit` comes from the user record. */
export interface StorageInfo {
  used: number;
  limit: number;
  percent: number;
  images: number;
  videos: number;
}