import { plainText } from "@/lib/content/rich-text";
import { RichContent } from "@/components/rich-content";
import { siteText } from "@/lib/content/site-copy";
import { getPublicSettings } from "@/lib/content/settings-cache";
import { contentMetadata } from "@/lib/content/seo";
import { CatalogLauncher } from "@/components/digital-catalog";
import { cachedRelated } from "@/lib/content/relationships-cache";
import { RelatedSection } from "@/components/related-section";
import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { Button, Container, Typography } from "@mui/material";
import { PublicShell } from "@/components/shells";
import { ProductGallery } from "@/components/product-gallery";
import { cachedPortfolio } from "@/lib/content/portfolio-cache";
export const dynamic = "force-dynamic";
const getItem = cache(cachedPortfolio);
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const item = await getItem((await params).slug);
  if (!item)
    return {
      title: "صفحه پیدا نشد | نماد ایران",
      robots: { index: false, follow: false },
    };
  return contentMetadata(item, "portfolio");
}
export default async function Page({ params }: Props) {
  const editableCopy = (await getPublicSettings()).siteCopy;
  const item = await getItem((await params).slug);
  if (!item) notFound();
  const related = await cachedRelated("project", item.id);
  const media = new Map(item.media.map((image) => [image.id, image]));
  const ordered = [
    item.featuredImage,
    ...item.images.filter((id) => id !== item.featuredImage),
  ]
    .map((id) => media.get(id))
    .filter((image): image is { id: string; alt: string } => !!image);
  const kinds: Record<string, string> = {
    packagingType: siteText(editableCopy, "970299ebd6d80370", "نوع بسته‌بندی"),
    application: siteText(editableCopy, "b67eba83fe604e3f", "کاربرد"),
    material: siteText(editableCopy, "1665bf3b10100104", "جنس"),
    printTechnique: siteText(editableCopy, "4cbbdea9a23df6a6", "تکنیک چاپ"),
  };
  return (
    <PublicShell>
      <main
        id="main-content"
        className="heritage-page"
        data-heritage="golestan"
      >
        <Container maxWidth="xl" sx={{ py: { xs: 7, md: 12 } }}>
          <Button href="/portfolio" variant="outlined">
            {siteText(editableCopy, "c0a76d517e0013a9", "همه نمونه‌کارها")}{" "}
          </Button>
          <div className="category-detail">
            <div>
              <Typography className="eyebrow">
                {siteText(
                  editableCopy,
                  "711023772f8a67f4",
                  "نمونه‌کار نماد ایران",
                )}
              </Typography>
              <Typography
                component="h1"
                variant="h3"
                sx={{ fontWeight: 700, mt: 2, mb: 2, overflowWrap: "anywhere" }}
              >
                {item.title}
              </Typography>
              {item.shortDescription && (
                <Typography component="div" sx={{ mb: 2 }}>
                  <RichContent value={item.shortDescription} />
                </Typography>
              )}
              {item.description && (
                <Typography
                  component="div"
                  color="text.secondary"
                  sx={{ whiteSpace: "pre-wrap", mb: 3 }}
                >
                  <RichContent value={item.description} />
                </Typography>
              )}
              {item.categoryInfo && (
                <Typography color="text.secondary">
                  {siteText(editableCopy, "f7de0d242884bea6", "دسته‌بندی:")}{" "}
                  <a
                    href={`/categories/${encodeURIComponent(item.categoryInfo.slug)}`}
                  >
                    {item.categoryInfo.title}
                  </a>
                </Typography>
              )}
              {item.industryNames.length > 0 && (
                <Typography color="text.secondary">
                  {siteText(editableCopy, "3d68b1096ae1529e", "صنایع:")}{" "}
                  {item.industryNames.join("، ")}
                </Typography>
              )}
              {item.serviceNames.length > 0 && (
                <Typography color="text.secondary">
                  {siteText(
                    editableCopy,
                    "2a9cea4ca911ef35",
                    "خدمات انجام‌شده:",
                  )}{" "}
                  {item.serviceNames.join("، ")}
                </Typography>
              )}
              {item.attributes.map((attribute, index) => (
                <Typography
                  key={`${attribute.kind}-${index}`}
                  color="text.secondary"
                >
                  {kinds[attribute.kind] ||
                    siteText(editableCopy, "c2553a0517c4341f", "ویژگی")}
                  : {attribute.title}
                </Typography>
              ))}
            </div>
            <div>
              <ProductGallery images={ordered} />
              <CatalogLauncher
                item={{
                  title: item.title,
                  description: plainText(item.shortDescription),
                  images: ordered,
                  color: item.catalogColor,
                  material: item.catalogMaterial,
                  detailHref: `/portfolio/${encodeURIComponent(item.slug)}`,
                  catalogHref: `/portfolio/${encodeURIComponent(item.slug)}/catalog`,
                }}
              />
            </div>
          </div>
          {(item.problem || item.solution || item.result) && (
            <section className="portfolio-story">
              <Typography className="eyebrow">
                {siteText(editableCopy, "8688e57ded3dd73a", "درباره پروژه")}
              </Typography>
              {(
                [
                  [
                    siteText(editableCopy, "eb5cf74111b4ac5f", "مسئله مشتری"),
                    item.problem,
                  ],
                  [
                    siteText(
                      editableCopy,
                      "1bcfbe712863cfa7",
                      "راهکار ارائه‌شده",
                    ),
                    item.solution,
                  ],
                  [
                    siteText(editableCopy, "15032e5d742de66d", "نتیجه"),
                    item.result,
                  ],
                ] as const
              )
                .filter(([, value]) => value)
                .map(([label, value]) => (
                  <div key={label} className="portfolio-story-item">
                    <Typography
                      component="h2"
                      variant="h5"
                      sx={{ fontWeight: 700 }}
                    >
                      {label}
                    </Typography>
                    <Typography
                      component="div"
                      color="text.secondary"
                      sx={{ whiteSpace: "pre-wrap" }}
                    >
                      <RichContent value={value} />
                    </Typography>
                  </div>
                ))}
            </section>
          )}
          <RelatedSection
            title={siteText(editableCopy, "aeaea7bf6a0a4a27", "محصولات مرتبط")}
            items={related.products}
            base="products"
          />
          <RelatedSection
            title={siteText(editableCopy, "5bcdb90d23213141", "خدمات مرتبط")}
            items={related.services}
            base="services"
          />
        </Container>
      </main>
    </PublicShell>
  );
}
