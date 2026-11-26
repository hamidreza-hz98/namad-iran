import mongoose, { Schema } from "mongoose";
const adminSchema = new Schema(
  {
    _id: { type: String, default: "primary" },
    username: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true, select: false },
    enabled: { type: Boolean, default: true },
  },
  { timestamps: true, bufferCommands: false },
);
const sessionSchema = new Schema(
  {
    _id: { type: String, required: true },
    adminId: { type: String, required: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true, bufferCommands: false },
);
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
const attemptSchema = new Schema(
  {
    _id: { type: String, required: true },
    count: { type: Number, required: true },
    expiresAt: { type: Date, required: true },
  },
  { bufferCommands: false },
);
attemptSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const Admin =
  mongoose.models.Admin || mongoose.model("Admin", adminSchema);
export const AdminSession =
  mongoose.models.AdminSession || mongoose.model("AdminSession", sessionSchema);
export const LoginAttempt =
  mongoose.models.LoginAttempt || mongoose.model("LoginAttempt", attemptSchema);
export const authModels = [Admin, AdminSession, LoginAttempt];
