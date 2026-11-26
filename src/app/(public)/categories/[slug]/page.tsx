import { RichContent } from "@/components/rich-content";
import { siteText } from "@/lib/content/site-copy";
import { getPublicSettings } from "@/lib/content/settings-cache";
import { contentMetadata } from "@/lib/content/seo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Box, Button, Container, Typography } from "@mui/material";
import { PublicShell } from "@/components/shells";
import { categoryJourney, getPublishedCategory } from "@/lib/content/catalog";
import { RelatedSection } from "@/components/related-section";
import { cache } from "react";
export const dynamic = "force-dynamic";
const getCategory = cache(getPublishedCategory);
type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string | string[] }>;
};
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const item = await getCategory((await params).slug);
  if (!item)
    return {
      title: "صفحه پیدا نشد | نماد ایران",
      robots: { index: false, follow: false },
    };
  return contentMetadata(item, "categories");
}
export default async function CategoryPage({ params, searchParams }: Props) {
  const editableCopy = (await getPublicSettings()).siteCopy;
  const item = await getCategory((await params).slug);
  if (!item) notFound();
  const raw = (await searchParams).page;
  const page =
    typeof raw === "string" && /^[1-9]\d{0,2}$/.test(raw) ? Number(raw) : 1;
  const groups = await categoryJourney(item.id, page);
  return (
    <PublicShell>
      <main id="main-content" className="heritage-page" data-heritage="simorgh">
        <Container maxWidth="xl" sx={{ py: { xs: 7, md: 12 } }}>
          <Button href="/categories" variant="outlined">
            {siteText(
              editableCopy,
              "d32a35754f31b5ef",
              "همه دسته‌بندی‌ها",
            )}{" "}
          </Button>
          <div
            className={`category-detail category-arrival category-arrival-${item.motionVariant}`}
          >
            <div>
              <Typography className="eyebrow">
                {siteText(
                  editableCopy,
                  "c84bb7b511fb88e1",
                  "دسته‌بندی بسته‌بندی",
                )}
              </Typography>
              <Typography
                component="h1"
                variant="h3"
                sx={{ fontWeight: 700, mt: 2, mb: 3, overflowWrap: "anywhere" }}
              >
                {item.title}
              </Typography>
              {item.description ? (
                <Typography
                  component="div"
                  color="text.secondary"
                  sx={{ whiteSpace: "pre-wrap", maxWidth: 720 }}
                >
                  <RichContent value={item.description} />
                </Typography>
              ) : (
                <Typography color="text.secondary">
                  {siteText(
                    editableCopy,
                    "2eac6b8f04b7eacc",
                    "اطلاعات تکمیلی این دسته‌بندی به‌زودی ارائه می‌شود.",
                  )}{" "}
                </Typography>
              )}
            </div>
            {item.image ? (
              <Box
                component="img"
                src={`/api/media/${item.image}/large`}
                alt=""
                className="category-detail-image"
              />
            ) : (
              <div
                className="category-placeholder category-detail-image"
                aria-hidden="true"
              >
                ◇
              </div>
            )}
          </div>
          <RelatedSection
            title={siteText(
              editableCopy,
              "4a357ce38ff0c22a",
              "محصولات این دسته",
            )}
            items={groups[0].items}
            base="products"
          />
          <RelatedSection
            title={siteText(
              editableCopy,
              "13aaa34fc806ab18",
              "نمونه‌کارهای این دسته",
            )}
            items={groups[1].items}
            base="portfolio"
          />
          <RelatedSection
            title={siteText(editableCopy, "fe08e6ce6ec2e512", "خدمات این دسته")}
            items={groups[2].items}
            base="services"
          />
          {groups.every((group) => group.total === 0) && (
            <Typography color="text.secondary" sx={{ mt: 5 }}>
              {siteText(
                editableCopy,
                "05c3a7f395d6811f",
                "هنوز محتوایی در این دسته منتشر نشده است.",
              )}{" "}
            </Typography>
          )}
          {(page > 1 || groups.some((group) => page * 12 < group.total)) && (
            <Box sx={{ display: "flex", gap: 2, alignItems: "center", mt: 4 }}>
              {page > 1 && (
                <Button href={`?page=${page - 1}`}>
                  {siteText(editableCopy, "58009aac4c4aec28", "صفحه قبل")}
                </Button>
              )}
              <Typography>
                {siteText(editableCopy, "5127a05057da97d2", "صفحه")}{" "}
                {page.toLocaleString("fa-IR")}
              </Typography>
              {groups.some((group) => page * 12 < group.total) && (
                <Button href={`?page=${page + 1}`}>
                  {siteText(editableCopy, "f24cdedad5a8ff77", "صفحه بعد")}
                </Button>
              )}
            </Box>
          )}
        </Container>
      </main>
    </PublicShell>
  );
}
