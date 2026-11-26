import mongoose from "mongoose";
import { getDatabaseEnv } from "@/lib/env";

type ConnectionCache = { promise: Promise<typeof mongoose> | null };
const globalCache = globalThis as typeof globalThis & {
  __namadMongo?: ConnectionCache;
};
const cache = (globalCache.__namadMongo ??= { promise: null });

/** Server only. Reuses in-flight work across hot reloads; never exposes URI or driver errors. */
export async function connectDatabase(): Promise<typeof mongoose> {
  const { mongodbUri } = getDatabaseEnv();
  if (mongoose.connection.readyState === 1) return mongoose;
  if (!cache.promise) {
    cache.promise = mongoose.connect(mongodbUri, {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 5000,
      autoIndex: process.env.NODE_ENV !== "production",
      bufferCommands: false,
    });
  }
  try {
    return await cache.promise;
  } catch {
    throw new Error("Unable to connect to the database.");
  } finally {
    cache.promise = null;
  }
}
