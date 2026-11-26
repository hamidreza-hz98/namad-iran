import type { MetadataRoute } from "next";
import { connectDatabase } from "@/lib/db/connect";
import { Category, Industry, Product, Project, Service } from "@/lib/db/models";
import { absolutePublicUrl } from "@/lib/content/seo";

export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!absolutePublicUrl("/")) return [];
  const paths = [
    "/",
    "/about",
    "/contact",
    "/faq",
    "/categories",
    "/products",
    "/portfolio",
    "/services",
    "/industries",
  ];
  const result: MetadataRoute.Sitemap = paths.map((path) => ({
    url: absolutePublicUrl(path)!,
  }));
  if (!process.env.MONGODB_URI) return result;
  await connectDatabase();
  const categories = await Category.find({ status: "published" })
    .select("slug updatedAt")
    .lean();
  const categoryIds = categories.map((item) => item._id);
  const visible = {
    status: "published",
    $or: [{ category: null }, { category: { $in: categoryIds } }],
  };
  const [industries, products, projects, services] = await Promise.all([
    Industry.find({ status: "published" }).select("slug updatedAt").lean(),
    Product.find(visible).select("slug updatedAt").lean(),
    Project.find(visible).select("slug updatedAt").lean(),
    Service.find(visible).select("slug updatedAt").lean(),
  ]);
  for (const [section, records] of [
    ["categories", categories],
    ["industries", industries],
    ["products", products],
    ["portfolio", projects],
    ["services", services],
  ] as const) {
    for (const item of records)
      result.push({
        url: absolutePublicUrl(`/${section}/${encodeURIComponent(item.slug)}`)!,
        lastModified: item.updatedAt,
      });
  }
  return result;
}
