import {
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import { promisify } from "node:util";
const scrypt = promisify(scryptCallback);
export const sessionCookieName =
  process.env.NODE_ENV === "production"
    ? "__Host-namad_session"
    : "namad_session";
export const sessionSeconds = 8 * 60 * 60;
export function normalizeUsername(input: string) {
  return input.trim().toLowerCase();
}
export function validUsername(input: string) {
  return /^[a-z0-9][a-z0-9._@-]{2,127}$/.test(input);
}
export function validPassword(input: string) {
  const size = Buffer.byteLength(input, "utf8");
  return size >= 12 && size <= 128;
}
export async function hashPassword(password: string) {
  if (!validPassword(password))
    throw new Error("Password must be 12–128 UTF-8 bytes.");
  const salt = randomBytes(16).toString("hex");
  const derived = (await scrypt(password, salt, 64)) as Buffer;
  return `scrypt$${salt}$${derived.toString("hex")}`;
}
export async function verifyPassword(password: string, encoded: string) {
  const [algorithm, salt, hash, extra] = encoded.split("$");
  if (
    algorithm !== "scrypt" ||
    !/^[a-f0-9]{32}$/.test(salt || "") ||
    !/^[a-f0-9]{128}$/.test(hash || "") ||
    extra !== undefined ||
    Buffer.byteLength(password, "utf8") > 128
  )
    return false;
  const actual = (await scrypt(password, salt, 64)) as Buffer;
  return timingSafeEqual(actual, Buffer.from(hash, "hex"));
}
export function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}
export function newToken() {
  return randomBytes(32).toString("hex");
}
export function validToken(value: string) {
  return /^[a-f0-9]{64}$/.test(value);
}
export function configuredOrigin() {
  const value = process.env.APP_ORIGIN;
  try {
    if (!value) throw new Error();
    const url = new URL(value);
    if (
      url.origin !== value ||
      !["http:", "https:"].includes(url.protocol) ||
      (process.env.NODE_ENV === "production" && url.protocol !== "https:")
    )
      throw new Error();
    return url.origin;
  } catch {
    throw new Error("APP_ORIGIN must be an origin, using HTTPS in production.");
  }
}
export function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return !!origin && origin === configuredOrigin();
}
