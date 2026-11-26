import type { MetadataRoute } from "next";
import { absolutePublicUrl } from "@/lib/content/seo";
export const dynamic = "force-dynamic";
export default function robots(): MetadataRoute.Robots {
  const sitemap = absolutePublicUrl("/sitemap.xml");
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] },
    ...(sitemap ? { sitemap } : {}),
  };
}
