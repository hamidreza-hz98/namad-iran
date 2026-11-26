import { unstable_cache } from "next/cache";
import { listServices, publicService } from "./services";
import { createHash } from "node:crypto";
import { getDatabaseEnv } from "@/lib/env";
export const SERVICE_TAG = "public-services";
const scope = () =>
  createHash("sha256").update(getDatabaseEnv().mongodbUri).digest("hex");
const list = unstable_cache(
  async (page: number, _scope: string) => {
    void _scope;
    return listServices(page, true);
  },
  ["public-services-list-v2"],
  { tags: [SERVICE_TAG], revalidate: 300 },
);
const detail = unstable_cache(
  async (slug: string, _scope: string) => {
    void _scope;
    return publicService(slug);
  },
  ["public-services-detail-v2"],
  { tags: [SERVICE_TAG], revalidate: 300 },
);
export function cachedServiceList(page: number) {
  return list(page, scope());
}
export function cachedService(slug: string) {
  return detail(slug, scope());
}
