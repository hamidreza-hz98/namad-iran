import { unstable_cache } from "next/cache";
import { createHash } from "node:crypto";
import { getDatabaseEnv } from "@/lib/env";
import { listPortfolio, publicPortfolio } from "./portfolio";
export const PORTFOLIO_TAG = "public-portfolio";
const scope = () =>
  createHash("sha256").update(getDatabaseEnv().mongodbUri).digest("hex");
const list = unstable_cache(
  async (page: number, featured: boolean, _scope: string) => {
    void _scope;
    return listPortfolio(page, true, featured);
  },
  ["portfolio-list-v1"],
  { tags: [PORTFOLIO_TAG], revalidate: 300 },
);
const detail = unstable_cache(
  async (slug: string, _scope: string) => {
    void _scope;
    return publicPortfolio(slug);
  },
  ["portfolio-detail-v1"],
  { tags: [PORTFOLIO_TAG], revalidate: 300 },
);
export function cachedPortfolioList(page: number, featured = false) {
  return list(page, featured, scope());
}
export function cachedPortfolio(slug: string) {
  return detail(slug, scope());
}
