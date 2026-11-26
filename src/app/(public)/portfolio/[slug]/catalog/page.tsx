import { getPublicSettings } from "@/lib/content/settings-cache";
import { PublicCopyProvider } from "@/components/public-copy-provider";
import { notFound } from "next/navigation";
import { DirectCatalog } from "@/components/digital-catalog";
import { cachedPortfolio } from "@/lib/content/portfolio-cache";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "کاتالوگ دیجیتال | نماد ایران",
  robots: { index: false, follow: true },
};
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const copy = (await getPublicSettings()).siteCopy;
  const item = await cachedPortfolio((await params).slug);
  if (!item) notFound();
  const media = new Map(item.media.map((image) => [image.id, image]));
  const images = [
    item.featuredImage,
    ...item.images.filter((id) => id !== item.featuredImage),
  ]
    .map((id) => media.get(id))
    .filter((image): image is { id: string; alt: string } => !!image);
  return (
    <PublicCopyProvider copy={copy}>
      <DirectCatalog
        item={{
          title: item.title,
          description: item.shortDescription,
          images,
          color: item.catalogColor,
          material: item.catalogMaterial,
          detailHref: `/portfolio/${encodeURIComponent(item.slug)}`,
          catalogHref: `/portfolio/${encodeURIComponent(item.slug)}/catalog`,
        }}
      />
    </PublicCopyProvider>
  );
}
