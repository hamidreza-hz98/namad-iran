import { unstable_cache, revalidateTag } from "next/cache";
import { listProducts, publicProduct } from "./products";
import { createHash } from "node:crypto";
import { getDatabaseEnv } from "@/lib/env";
export const PRODUCT_TAG = "public-products";
const scope = () =>
  createHash("sha256").update(getDatabaseEnv().mongodbUri).digest("hex");
const list = unstable_cache(
  async (page: number, _scope: string) => {
    void _scope;
    return listProducts(page, true);
  },
  ["public-products-list-v2"],
  { tags: [PRODUCT_TAG], revalidate: 300 },
);
const detail = unstable_cache(
  async (slug: string, _scope: string) => {
    void _scope;
    return publicProduct(slug);
  },
  ["public-products-detail-v2"],
  { tags: [PRODUCT_TAG], revalidate: 300 },
);
export function cachedProductList(page: number) {
  return list(page, scope());
}
export function cachedProduct(slug: string) {
  return detail(slug, scope());
}
// Call from authenticated mutation route handlers after a successful database commit.
export function invalidateProducts() {
  revalidateTag(PRODUCT_TAG, { expire: 0 });
  revalidateTag("public-portfolio", { expire: 0 });
  revalidateTag("public-services", { expire: 0 });
  revalidateTag("public-relations", { expire: 0 });
  revalidateTag("public-settings", { expire: 0 });
  revalidateTag("public-form-choices", { expire: 0 });
  revalidateTag("public-search", { expire: 0 });
  revalidateTag("public-filtered", { expire: 0 });
  revalidateTag("home-banners", { expire: 0 });
}
