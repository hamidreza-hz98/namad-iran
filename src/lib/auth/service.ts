import { connectDatabase } from "@/lib/db/connect";
import { Admin, AdminSession, LoginAttempt } from "./models";
import {
  digest,
  hashPassword,
  newToken,
  normalizeUsername,
  sessionSeconds,
  validPassword,
  validToken,
  validUsername,
  verifyPassword,
} from "./security";
const DUMMY_HASH = `scrypt$${"00".repeat(16)}$${"00".repeat(64)}`;
const windowMs = 15 * 60 * 1000;

export async function bootstrapAdmin(usernameInput: string, password: string) {
  const username = normalizeUsername(usernameInput);
  if (!validUsername(username) || !validPassword(password))
    throw new Error("Invalid administrator credentials.");
  await connectDatabase();
  const existing = await Admin.exists({ _id: "primary" });
  if (existing) return false;
  const passwordHash = await hashPassword(password);
  try {
    await Admin.create({
      _id: "primary",
      username,
      passwordHash,
      enabled: true,
    });
    return true;
  } catch (error) {
    if ((error as { code?: number }).code === 11000) return false;
    throw error;
  }
}

async function allowedAttempt(username: string) {
  const bucket = Math.floor(Date.now() / windowMs);
  const expiresAt = new Date((bucket + 1) * windowMs + windowMs);
  const update = { $inc: { count: 1 }, $setOnInsert: { expiresAt } };
  const opts = {
    upsert: true,
    returnDocument: "after" as const,
    setDefaultsOnInsert: true,
  };
  const global = await LoginAttempt.findOneAndUpdate(
    { _id: `global:${bucket}` },
    update,
    opts,
  ).lean();
  if (!global || global.count > 120) return false;
  const account = await LoginAttempt.findOneAndUpdate(
    { _id: `user:${digest(username)}:${bucket}` },
    update,
    opts,
  ).lean();
  return !!account && account.count <= 8;
}

export async function login(usernameInput: string, password: string) {
  const username = normalizeUsername(usernameInput);
  await connectDatabase();
  if (!(await allowedAttempt(username))) return { status: "limited" as const };
  const admin = validUsername(username)
    ? await Admin.findOne({ _id: "primary", username, enabled: true })
        .select("+passwordHash")
        .lean()
    : null;
  const matched = await verifyPassword(
    password,
    admin?.passwordHash || DUMMY_HASH,
  );
  if (!admin || !matched) return { status: "invalid" as const };
  const token = newToken();
  const expiresAt = new Date(Date.now() + sessionSeconds * 1000);
  await AdminSession.create({
    _id: digest(token),
    adminId: admin._id,
    expiresAt,
  });
  return { status: "ok" as const, token, expiresAt };
}
export async function authenticate(token?: string) {
  if (!token || !validToken(token)) return null;
  await connectDatabase();
  const session = await AdminSession.findOne({
    _id: digest(token),
    expiresAt: { $gt: new Date() },
  }).lean();
  if (!session) return null;
  const admin = await Admin.findOne({ _id: session.adminId, enabled: true })
    .select("username")
    .lean();
  return admin ? { username: admin.username as string } : null;
}
export async function revokeSession(token?: string) {
  if (!token || !validToken(token)) return;
  await connectDatabase();
  await AdminSession.deleteOne({ _id: digest(token) });
}
