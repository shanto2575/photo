/** Client-safe album record (serialized from the Mongoose document). */
export interface AlbumItem {
  id: string;
  userId: string;
  name: string;
  description: string;
  coverMediaId: string | null;
  itemCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AlbumMediaItem {
  albumId: string;
  mediaId: string;
  createdAt: string;
}