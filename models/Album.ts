import mongoose, { Schema, model, models, type Model } from "mongoose";

export interface AlbumDoc {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  name: string;
  description: string;
  coverMediaId: mongoose.Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const albumSchema = new Schema<AlbumDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, default: "", maxlength: 500 },
    coverMediaId: { type: Schema.Types.ObjectId, ref: "Media", default: null },
  },
  { timestamps: true },
);

albumSchema.index({ userId: 1, createdAt: -1 });

export const Album: Model<AlbumDoc> =
  models.Album ?? model<AlbumDoc>("Album", albumSchema);