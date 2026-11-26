import { createHash } from "node:crypto";
import { unstable_cache } from "next/cache";
import { getDatabaseEnv } from "@/lib/env";
import { listCatalog } from "./catalog";
import { listProducts } from "./products";
import { listServices } from "./services";
import { listPortfolio } from "./portfolio";

export type MegaItem = { title: string; href: string; image: string };
export type MegaMenus = Record<string, MegaItem[]>;
const load = unstable_cache(
  async (_scope: string): Promise<MegaMenus> => {
    void _scope;
    const results = await Promise.allSettled([
      listCatalog("categories", 1, true),
      listProducts(1, true),
      listServices(1, true),
      listCatalog("industries", 1, true),
      listPortfolio(1, true),
    ]);
    const paths = [
      "/categories",
      "/products",
      "/services",
      "/industries",
      "/portfolio",
    ];
    return Object.fromEntries(
      results.map((result, index) => {
        const path = paths[index];
        if (result.status !== "fulfilled") return [path, []];
        const items = result.value.items.slice(0, 6).map((item) => ({
          title: item.title,
          href: `${path}/${encodeURIComponent(item.slug)}`,
          image:
            "image" in item
              ? item.image
              : item.featuredImage || item.images[0] || "",
        }));
        return [path, items];
      }),
    );
  },
  ["public-mega-menu-v1"],
  { tags: ["public-products"], revalidate: 300 },
);
export async function getMegaMenus(): Promise<MegaMenus> {
  if (!process.env.MONGODB_URI) return {};
  try {
    return await load(
      createHash("sha256").update(getDatabaseEnv().mongodbUri).digest("hex"),
    );
  } catch {
    return {};
  }
}
