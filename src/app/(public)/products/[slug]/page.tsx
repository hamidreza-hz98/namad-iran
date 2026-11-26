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
import { Box, Button, Container, Typography } from "@mui/material";
import { PublicShell } from "@/components/shells";
import { ProductGallery } from "@/components/product-gallery";
import { cachedProduct } from "@/lib/content/product-cache";
export const dynamic = "force-dynamic";
const getProduct = cache(cachedProduct);
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const item = await getProduct((await params).slug);
  if (!item)
    return {
      title: "صفحه پیدا نشد | نماد ایران",
      robots: { index: false, follow: false },
    };
  return contentMetadata(item, "products");
}
export default async function ProductPage({ params }: Props) {
  const editableCopy = (await getPublicSettings()).siteCopy;
  const item = await getProduct((await params).slug);
  if (!item) notFound();
  const related = await cachedRelated("product", item.id);
  const mediaById = new Map(item.media.map((image) => [image.id, image]));
  const ordered = [
    item.featuredImage,
    ...item.images.filter((id) => id !== item.featuredImage),
  ]
    .map((id) => mediaById.get(id))
    .filter((image): image is { id: string; alt: string } => !!image);
  const kindLabels: Record<string, string> = {
    packagingType: siteText(editableCopy, "b2020f6b00a38696", "نوع بسته‌بندی"),
    application: siteText(editableCopy, "83797c19ed86cb5a", "کاربرد"),
    material: siteText(editableCopy, "362b66b4bf45bbce", "جنس"),
    printTechnique: siteText(editableCopy, "7ecdfbb30b30d39f", "تکنیک چاپ"),
  };
  return (
    <PublicShell>
      <main
        id="main-content"
        className="heritage-page"
        data-heritage="haft-peykar"
      >
        <Container maxWidth="xl" sx={{ py: { xs: 7, md: 12 } }}>
          <Button href="/products" variant="outlined">
            {siteText(editableCopy, "c24f65d9036f6947", "همه محصولات")}{" "}
          </Button>
          <div className="category-detail">
            <div>
              <Typography className="eyebrow">
                {siteText(
                  editableCopy,
                  "f9aca790aeb8fd87",
                  "محصولات نماد ایران",
                )}
              </Typography>
              <Typography
                component="h1"
                variant="h3"
                sx={{ fontWeight: 700, mt: 2, mb: 2, overflowWrap: "anywhere" }}
              >
                {item.title}
              </Typography>
              {item.badges.length > 0 && (
                <Typography className="eyebrow" sx={{ mb: 2 }}>
                  {item.badges.join(" · ")}
                </Typography>
              )}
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
                  {siteText(editableCopy, "96503a307e0e3faa", "دسته‌بندی:")}{" "}
                  <a
                    href={`/categories/${encodeURIComponent(item.categoryInfo.slug)}`}
                  >
                    {item.categoryInfo.title}
                  </a>
                </Typography>
              )}
              {item.industryNames.length > 0 && (
                <Typography color="text.secondary">
                  {siteText(editableCopy, "2e9dc7c5ae28ed04", "صنایع:")}{" "}
                  {item.industryNames.join("، ")}
                </Typography>
              )}
              {item.attributes.map((attribute, index) => (
                <Typography
                  key={`${attribute.kind}-${index}`}
                  color="text.secondary"
                >
                  {kindLabels[attribute.kind] ||
                    siteText(editableCopy, "69f3c5f66fc570da", "ویژگی")}
                  : {attribute.title}
                </Typography>
              ))}
              <Button
                href={`/consultation?product=${encodeURIComponent(item.slug)}`}
                variant="contained"
                sx={{ mt: 4 }}
              >
                {siteText(
                  editableCopy,
                  "b0c00eade37f8950",
                  "درخواست مشاوره درباره این محصول",
                )}{" "}
              </Button>
              <Button
                href={`/inquiry?product=${encodeURIComponent(item.slug)}`}
                variant="outlined"
                sx={{ mt: 4, mx: 1 }}
              >
                {siteText(
                  editableCopy,
                  "90e069b812214b2c",
                  "درخواست استعلام",
                )}{" "}
              </Button>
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
                  detailHref: `/products/${encodeURIComponent(item.slug)}`,
                  catalogHref: `/products/${encodeURIComponent(item.slug)}/catalog`,
                }}
              />
            </div>
          </div>
          <section
            className="packaging-details"
            aria-labelledby="packaging-details-heading"
          >
            <div className="packaging-details-heading">
              <span className="eyebrow">تصویرسازی مفهومی</span>
              <h2 id="packaging-details-heading">
                جزئیاتی که بسته‌بندی را ماندگار می‌کنند
              </h2>
              <p>
                برداشت‌هایی از جنس، نقش و پرداخت چاپ؛ این تصاویر نمای واقعی
                محصول بالا نیستند.
              </p>
            </div>
            <p className="packaging-inspiration-source">
              الهام باستانی، برداشت امروزی ·{" "}
              <a
                href="https://www.metmuseum.org/art/collection/search/322923"
                target="_blank"
                rel="noreferrer"
              >
                درباره گل‌نگاره‌های تخت‌جمشید در موزه متروپولیتن
              </a>
            </p>
            <div
              className="packaging-details-grid"
              role="region"
              tabIndex={0}
              aria-label="روایت نقش‌های مفهومی بسته‌بندی"
            >
              {[
                {
                  image: "box",
                  title: "نقش برجسته و لبه برنزی",
                  alt: "جعبه سبز مفهومی با نقش برجسته و جزئیات طلایی",
                  story:
                    "گل‌نگاره‌های نقش‌برجسته تخت‌جمشید، الهام‌بخش نقش برجسته روی درِ این جعبه مفهومی هستند.",
                },
                {
                  image: "paper",
                  title: "کاغذ دست‌ساز و بند پارچه‌ای",
                  alt: "بسته‌بندی مفهومی با بافت کاغذ و بند پارچه‌ای سبز",
                  story:
                    "در این برداشت امروزی، گل‌نگاره با الهام از نقش‌های تخت‌جمشید به شکل مهری روی بند پارچه‌ای نشسته است.",
                },
                {
                  image: "foil",
                  title: "چاپ فلزی از نزدیک",
                  alt: "نمای نزدیک مفهومی از نقش برجسته و چاپ فلزی روی کاغذ سبز",
                  story:
                    "در این تصویر مفهومی، گل‌نگاره‌ای با الهام از تخت‌جمشید به پرداختی برجسته و فلزی بر سطح کاغذ تبدیل شده است.",
                },
              ].map((detail) => (
                <figure className="packaging-detail-card" key={detail.image}>
                  <Box
                    component="img"
                    loading="lazy"
                    src={`/images/packaging-concepts/${detail.image}.webp`}
                    alt={detail.alt}
                    width={1024}
                    height={1024}
                  />
                  <figcaption>
                    <strong>{detail.title}</strong>
                    <p>{detail.story}</p>
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
          <RelatedSection
            title={siteText(editableCopy, "a5e820bc6c622545", "محصولات مرتبط")}
            items={related.products}
            base="products"
          />
          <RelatedSection
            title={siteText(
              editableCopy,
              "fb40ca93e21ff6ac",
              "نمونه‌کارهای مرتبط",
            )}
            items={related.projects}
            base="portfolio"
          />
        </Container>
      </main>
    </PublicShell>
  );
}
