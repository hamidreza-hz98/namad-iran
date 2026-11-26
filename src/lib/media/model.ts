import mongoose, { Schema } from "mongoose";
const variant = new Schema(
  {
    data: { type: Buffer, required: true, select: false },
    width: { type: Number, required: true },
    height: { type: Number, required: true },
    size: { type: Number, required: true },
  },
  { _id: false },
);
const mediaSchema = new Schema(
  {
    filename: { type: String, required: true, maxlength: 180 },
    originalType: {
      type: String,
      enum: ["image/jpeg", "image/png", "image/webp"],
      required: true,
    },
    alt: { type: String, default: "", maxlength: 300 },
    isPublic: { type: Boolean, default: false, required: true },
    variants: {
      thumb: { type: variant, required: true },
      medium: { type: variant, required: true },
      large: { type: variant, required: true },
    },
  },
  { timestamps: true, bufferCommands: false },
);
mediaSchema.index({ createdAt: -1, _id: -1 });
mediaSchema.index({ originalType: 1, createdAt: -1 });
export const Media =
  mongoose.models.Media || mongoose.model("Media", mediaSchema);
