import { createHash } from "node:crypto";
import { unstable_cache } from "next/cache";
import { getDatabaseEnv } from "@/lib/env";
import { listBanners } from "./banners";
const get = unstable_cache(
  async (scope: string) => {
    void scope;
    return listBanners(1, true);
  },
  ["home-banners-v1"],
  { tags: ["home-banners"], revalidate: 300 },
);
export function cachedBanners() {
  return get(
    createHash("sha256").update(getDatabaseEnv().mongodbUri).digest("hex"),
  );
}
