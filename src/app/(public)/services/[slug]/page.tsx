import { RichContent } from "@/components/rich-content";
import { siteText } from "@/lib/content/site-copy";
import { getPublicSettings } from "@/lib/content/settings-cache";
import { contentMetadata } from "@/lib/content/seo";
import { cachedRelated } from "@/lib/content/relationships-cache";
import { RelatedSection } from "@/components/related-section";
import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { Button, Container, Typography } from "@mui/material";
import { PublicShell } from "@/components/shells";
import { ProductGallery } from "@/components/product-gallery";
import { cachedService } from "@/lib/content/service-cache";
export const dynamic = "force-dynamic";
const getService = cache(cachedService);
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const item = await getService((await params).slug);
  if (!item)
    return {
      title: "صفحه پیدا نشد | نماد ایران",
      robots: { index: false, follow: false },
    };
  return contentMetadata(item, "services");
}
export default async function ServicePage({ params }: Props) {
  const editableCopy = (await getPublicSettings()).siteCopy;
  const item = await getService((await params).slug);
  if (!item) notFound();
  const related = await cachedRelated("service", item.id);
  const mediaById = new Map(item.media.map((image) => [image.id, image]));
  const ordered = [
    item.featuredImage,
    ...item.images.filter((id) => id !== item.featuredImage),
  ]
    .map((id) => mediaById.get(id))
    .filter((image): image is { id: string; alt: string } => !!image);
  const kindLabels: Record<string, string> = {
    packagingType: siteText(editableCopy, "27904f3ed3e683ef", "نوع بسته‌بندی"),
    application: siteText(editableCopy, "1fd490aeaf5aca8d", "کاربرد"),
    material: siteText(editableCopy, "88beec514a3f4183", "جنس"),
    printTechnique: siteText(editableCopy, "51e15e656c6259e1", "تکنیک چاپ"),
  };
  return (
    <PublicShell>
      <main id="main-content" className="heritage-page" data-heritage="ney">
        <Container maxWidth="xl" sx={{ py: { xs: 7, md: 12 } }}>
          <Button href="/services" variant="outlined">
            {siteText(editableCopy, "82eeea3b0993bfad", "همه خدمات")}{" "}
          </Button>
          <div className="category-detail">
            <div>
              <Typography className="eyebrow">
                {siteText(editableCopy, "a929a40ce40b8822", "خدمات نماد ایران")}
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
                  {siteText(editableCopy, "8702146eaa37242c", "دسته‌بندی:")}{" "}
                  <a
                    href={`/categories/${encodeURIComponent(item.categoryInfo.slug)}`}
                  >
                    {item.categoryInfo.title}
                  </a>
                </Typography>
              )}
              {item.industryLinks.length > 0 && (
                <Typography color="text.secondary">
                  {siteText(editableCopy, "10845fff9c3ca4bc", "صنایع:")}{" "}
                  {item.industryLinks.map((industry, index) => (
                    <span key={industry.slug}>
                      {index > 0 && "، "}
                      <a
                        href={`/industries/${encodeURIComponent(industry.slug)}`}
                      >
                        {industry.title}
                      </a>
                    </span>
                  ))}
                </Typography>
              )}
              {item.stages.length > 0 && (
                <>
                  <Typography component="h2" variant="h6" sx={{ mt: 3 }}>
                    {siteText(
                      editableCopy,
                      "e2c7cd1ad7e97239",
                      "مراحل ارائه خدمت",
                    )}{" "}
                  </Typography>
                  <ol>
                    {item.stages.map((stage, index) => (
                      <li key={index}>{stage}</li>
                    ))}
                  </ol>
                </>
              )}
              {item.attributes.map((attribute, index) => (
                <Typography
                  key={`${attribute.kind}-${index}`}
                  color="text.secondary"
                >
                  {kindLabels[attribute.kind] ||
                    siteText(editableCopy, "db26800dfadcb091", "ویژگی")}
                  : {attribute.title}
                </Typography>
              ))}
              <Button
                href={`/consultation?service=${encodeURIComponent(item.slug)}`}
                variant="contained"
                sx={{ mt: 4 }}
              >
                {siteText(
                  editableCopy,
                  "5e4f9e8953fd133d",
                  "درخواست مشاوره درباره این خدمت",
                )}{" "}
              </Button>
              <Button
                href={`/inquiry?service=${encodeURIComponent(item.slug)}`}
                variant="outlined"
                sx={{ mt: 4, mx: 1 }}
              >
                {siteText(
                  editableCopy,
                  "88ddca5f8f00ef62",
                  "درخواست استعلام",
                )}{" "}
              </Button>
            </div>
            <ProductGallery images={ordered} />
          </div>
          <RelatedSection
            title={siteText(
              editableCopy,
              "676bcf62f1d43d40",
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
