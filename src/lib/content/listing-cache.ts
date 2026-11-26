import { createHash } from "node:crypto";
import { unstable_cache } from "next/cache";
import { getDatabaseEnv } from "@/lib/env";
import { listFiltered } from "./listing";
import type { ListingQuery, ListingType } from "./listing-query";
const get = unstable_cache(
  async (type: ListingType, query: ListingQuery, scope: string) => {
    void scope;
    return listFiltered(type, query);
  },
  ["filtered-list-v1"],
  { tags: ["public-filtered"], revalidate: 300 },
);
export function cachedFiltered(type: ListingType, query: ListingQuery) {
  return get(
    type,
    query,
    createHash("sha256").update(getDatabaseEnv().mongodbUri).digest("hex"),
  );
}
