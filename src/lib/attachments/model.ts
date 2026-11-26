import mongoose, { Schema } from "mongoose";
const schema = new Schema(
  {
    messageId: {
      type: Schema.Types.ObjectId,
      ref: "Message",
      required: true,
      index: true,
    },
    name: { type: String, required: true, maxlength: 180 },
    contentType: {
      type: String,
      enum: ["application/pdf", "image/webp"],
      required: true,
    },
    size: { type: Number, required: true, min: 1 },
    data: { type: Buffer, required: true, select: false },
  },
  { timestamps: true, bufferCommands: false },
);
export const MessageAttachment =
  mongoose.models.MessageAttachment ||
  mongoose.model("MessageAttachment", schema);
