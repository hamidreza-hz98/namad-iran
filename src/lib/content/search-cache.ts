import { unstable_cache } from "next/cache";
import { createHash } from "node:crypto";
import { getDatabaseEnv } from "@/lib/env";
import { normalizeSearch } from "./search-normalize";
import { searchContent } from "./search";
const search = unstable_cache(
  async (query: string, page: number, limit: number, scope: string) => {
    void scope;
    return searchContent(query, page, limit);
  },
  ["search-v2"],
  { tags: ["public-search"], revalidate: 60 },
);
export function cachedSearch(query: string, page: number, limit = 12) {
  return search(
    normalizeSearch(query),
    page,
    limit,
    createHash("sha256").update(getDatabaseEnv().mongodbUri).digest("hex"),
  );
}
