import mongoose, { Schema, model, models, type Model } from "mongoose";

export type MediaType = "image" | "video";

export interface MediaDoc {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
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
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const mediaSchema = new Schema<MediaDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: { type: String, enum: ["image", "video"], required: true, index: true },
    originalName: { type: String, required: true },
    url: { type: String, required: true },
    /** Persisted for posterity only; the API always regenerates a signed thumbnail at read time. */
    thumbnailUrl: { type: String, default: "" },
    publicId: { type: String, required: true, unique: true },
    resourceType: { type: String, required: true },
    format: { type: String, required: true },
    size: { type: Number, required: true, min: 0 },
    width: { type: Number, default: 0 },
    height: { type: Number, default: 0 },
    duration: { type: Number, default: null },
    isFavorite: { type: Boolean, default: false, index: true },
    isDeleted: { type: Boolean, default: false, index: true },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

mediaSchema.index({ userId: 1, isDeleted: 1, createdAt: -1 });
mediaSchema.index({ userId: 1, originalName: 1 });

export const Media: Model<MediaDoc> =
  models.Media ?? model<MediaDoc>("Media", mediaSchema);