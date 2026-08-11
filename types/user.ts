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

export interface StorageUsage {
  total: number;
  images: number;
  videos: number;
  limit: number;
  count: number;
  photos: number;
  videosCount: number;
  favorites: number;
}