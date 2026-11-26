import { createHash } from "node:crypto";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { getDatabaseEnv } from "@/lib/env";
import { defaultSettings, readSettings } from "./settings";
const read = unstable_cache(
  async (scope: string) => {
    void scope;
    return readSettings();
  },
  ["public-site-settings-v1"],
  { tags: ["public-settings"], revalidate: 300 },
);
export const getPublicSettings = cache(async () => {
  if (!process.env.MONGODB_URI) return defaultSettings();
  try {
    return await read(
      createHash("sha256").update(getDatabaseEnv().mongodbUri).digest("hex"),
    );
  } catch {
    return defaultSettings();
  }
});
