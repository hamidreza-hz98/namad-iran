import { unstable_cache } from "next/cache";
import { createHash } from "node:crypto";
import { getDatabaseEnv } from "@/lib/env";
import { findRelated } from "./relationships";
const related = unstable_cache(
  async (
    kind: "product" | "project" | "service",
    id: string,
    scope: string,
  ) => {
    void scope;
    return findRelated(kind, id);
  },
  ["related-content-v1"],
  { tags: ["public-relations"], revalidate: 300 },
);
export function cachedRelated(
  kind: "product" | "project" | "service",
  id: string,
) {
  const scope = createHash("sha256")
    .update(getDatabaseEnv().mongodbUri)
    .digest("hex");
  return related(kind, id, scope);
}
