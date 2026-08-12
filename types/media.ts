export type MediaType = "image" | "video";

/** Client-safe media record (serialized from the Mongoose document). */
export interface MediaItem {
  id: string;
  userId: string;
  type: MediaType;
  originalName: string;
  url: string;
  thumbnailUrl: string;
  publicId: string;
  resourceType: string;
  format: string;
  size: number;
  width: number;
  height: number;
  duration: number | null;
  isFavorite: boolean;
  isDeleted: boolean;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MediaListResponse {
  items: MediaItem[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

export type MediaSort =
  | "newest"
  | "oldest"
  | "name-asc"
  | "name-desc"
  | "size-desc"
  | "size-asc";

export interface MediaQuery {
  page?: number;
  limit?: number;
  type?: MediaType;
  format?: string;
  /** Multi-select formats (JPG,PNG,...) — serialized comma-separated. */
  formats?: string[];
  favorite?: boolean;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  sort?: MediaSort;
}