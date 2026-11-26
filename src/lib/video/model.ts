import mongoose, { Schema } from "mongoose";
const schema = new Schema(
  {
    key: { type: String, required: true, unique: true, enum: ["home"] },
    data: { type: Buffer, required: true, select: false },
    size: { type: Number, required: true },
    filename: { type: String, required: true, maxlength: 180 },
    published: { type: Boolean, default: false },
  },
  { timestamps: true, bufferCommands: false },
);
export const HomeVideo =
  mongoose.models.HomeVideo || mongoose.model("HomeVideo", schema);
