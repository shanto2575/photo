import mongoose, { Schema, model, models, type Model } from "mongoose";

export interface AlbumMediaDoc {
  _id: mongoose.Types.ObjectId;
  albumId: mongoose.Types.ObjectId;
  mediaId: mongoose.Types.ObjectId;
  createdAt: Date;
}

const albumMediaSchema = new Schema<AlbumMediaDoc>(
  {
    albumId: {
      type: Schema.Types.ObjectId,
      ref: "Album",
      required: true,
      index: true,
    },
    mediaId: {
      type: Schema.Types.ObjectId,
      ref: "Media",
      required: true,
      index: true,
    },
  },
  { timestamps: true },
);

albumMediaSchema.index({ albumId: 1, mediaId: 1 }, { unique: true });

export const AlbumMedia: Model<AlbumMediaDoc> =
  models.AlbumMedia ?? model<AlbumMediaDoc>("AlbumMedia", albumMediaSchema);