import { plainText } from "@/lib/content/rich-text";
import { RichContent } from "@/components/rich-content";
import { siteText } from "@/lib/content/site-copy";
import { getPublicSettings } from "@/lib/content/settings-cache";
import { contentMetadata } from "@/lib/content/seo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Box, Button, Container, Typography } from "@mui/material";
import { PublicShell } from "@/components/shells";
import { industryJourney, getPublishedIndustry } from "@/lib/content/catalog";
import { cache } from "react";
export const dynamic = "force-dynamic";
const getIndustry = cache(getPublishedIndustry);
type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string | string[] }>;
};
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const item = await getIndustry((await params).slug);
  if (!item)
    return {
      title: "صفحه پیدا نشد | نماد ایران",
      robots: { index: false, follow: false },
    };
  return contentMetadata(item, "industries");
}
export default async function IndustryPage({ params, searchParams }: Props) {
  const editableCopy = (await getPublicSettings()).siteCopy;
  const item = await getIndustry((await params).slug);
  if (!item) notFound();
  const raw = (await searchParams).page;
  const page =
    typeof raw === "string" && /^[1-9]\d{0,3}$/.test(raw) ? Number(raw) : 1;
  const groups = await industryJourney(item.id, page);
  return (
    <PublicShell>
      <main
        id="main-content"
        className="heritage-page"
        data-heritage="gol-o-bolbol"
      >
        <Container maxWidth="xl" sx={{ py: { xs: 7, md: 12 } }}>
          <Button href="/industries" variant="outlined">
            {siteText(editableCopy, "f61e178d3b8e11f6", "همه صنایع")}{" "}
          </Button>
          <div className="category-detail">
            <div>
              <Typography className="eyebrow">
                {siteText(editableCopy, "99d4b29e76b522c9", "صنایع")}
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
                    "d513e263da25fc66",
                    "اطلاعات تکمیلی این صنعت به‌زودی ارائه می‌شود.",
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
          {groups.map((group, index) => {
            const labels = [
              siteText(editableCopy, "a05301d99f4f4e98", "محصولات مرتبط"),
              siteText(editableCopy, "690e885658d779f3", "نمونه‌کارهای مرتبط"),
              siteText(editableCopy, "44f59431c774dd9b", "خدمات مرتبط"),
            ];
            const paths = ["products", "portfolio", "services"];
            return (
              <section key={paths[index]} style={{ marginTop: "4rem" }}>
                <Typography component="h2" variant="h4" sx={{ mb: 3 }}>
                  {labels[index]}
                </Typography>
                {group.items.length ? (
                  <div className="category-grid">
                    {group.items.map((entry) => (
                      <a
                        key={entry.id}
                        className="category-card"
                        href={`/${paths[index]}/${encodeURIComponent(entry.slug)}`}
                      >
                        {entry.image ? (
                          <Box
                            component="img"
                            src={`/api/media/${entry.image}/medium`}
                            alt=""
                            loading="lazy"
                          />
                        ) : (
                          <div
                            className="category-placeholder"
                            aria-hidden="true"
                          >
                            ◇
                          </div>
                        )}
                        <div className="category-card-content">
                          <Typography component="h3" variant="h6">
                            {entry.title}
                          </Typography>
                          {entry.shortDescription && (
                            <Typography color="text.secondary">
                              {plainText(entry.shortDescription)}
                            </Typography>
                          )}
                          <span className="category-link">
                            {siteText(
                              editableCopy,
                              "a8869605a9cae204",
                              "مشاهده جزئیات",
                            )}
                          </span>
                        </div>
                      </a>
                    ))}
                  </div>
                ) : (
                  <Typography color="text.secondary">
                    {siteText(
                      editableCopy,
                      "ff80173546150150",
                      "موردی در این صفحه ثبت نشده است.",
                    )}{" "}
                  </Typography>
                )}
              </section>
            );
          })}
          <div style={{ display: "flex", gap: "1rem", marginTop: "2rem" }}>
            {page > 1 && (
              <Button href={`?page=${page - 1}`}>
                {siteText(editableCopy, "4bb1af520b385784", "صفحه قبل")}
              </Button>
            )}
            <Typography>
              {siteText(editableCopy, "7d6d275641e83764", "صفحه")}{" "}
              {page.toLocaleString("fa-IR")}
            </Typography>
            {groups.some((group) => page * 12 < group.total) && (
              <Button href={`?page=${page + 1}`}>
                {siteText(editableCopy, "dd07a0d2618a9908", "صفحه بعد")}
              </Button>
            )}
          </div>
        </Container>
      </main>
    </PublicShell>
  );
}
