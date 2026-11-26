import { ExhibitionLink } from "@/components/exhibition-link";
import { plainText } from "@/lib/content/rich-text";
import { siteText } from "@/lib/content/site-copy";
import { getPublicSettings } from "@/lib/content/settings-cache";
import { staticMetadata } from "@/lib/content/static-metadata";
import Link from "next/link";
import { Box, Button, Container, Stack, Typography } from "@mui/material";
import { PublicShell } from "@/components/shells";
import { cachedServiceList } from "@/lib/content/service-cache";
export const dynamic = "force-dynamic";
export const generateMetadata = () => staticMetadata("services");
export default async function ServicesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const editableCopy = (await getPublicSettings()).siteCopy;
  const params = await searchParams;
  const raw = typeof params.page === "string" ? params.page : "1";
  const page = /^[1-9]\d{0,3}$/.test(raw) ? Number(raw) : 1;
  const result = await cachedServiceList(page);
  return (
    <PublicShell>
      <main id="main-content" className="heritage-page" data-heritage="ney">
        <Container
          className="catalog-listing"
          maxWidth="xl"
          sx={{ py: { xs: 5, md: 8 } }}
        >
          <div className="catalog-heading">
            <Typography className="eyebrow">
              {siteText(editableCopy, "56b8072edaa22510", "دنیای بسته‌بندی")}
            </Typography>
            <Typography
              component="h1"
              variant="h3"
              sx={{ fontWeight: 700, mt: 2, mb: 2 }}
            >
              {siteText(editableCopy, "741566a78092fde7", "خدمات")}{" "}
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 5 }}>
              {siteText(
                editableCopy,
                "0a6bd94239fb11bb",
                "خدمات ثبت‌شده نماد ایران را مشاهده کنید.",
              )}{" "}
            </Typography>
            <div className="heritage-story">
              <span>روایت ادبی</span>
              <span>
                آواز نی و حکایت جدایی <i aria-hidden="true">·</i> مثنوی مولوی
              </span>
              <span className="heritage-story-text">
                مثنوی با آواز نی آغاز می‌شود؛ حکایتی از جدایی و اشتیاق.
              </span>
            </div>
          </div>
          <ExhibitionLink type="services" />
          {result.items.length ? (
            <div className="category-grid">
              {result.items.map((item) => (
                <Link
                  key={item.id}
                  href={`/services/${encodeURIComponent(item.slug)}`}
                  className="category-card"
                >
                  {item.featuredImage ? (
                    <Box
                      component="img"
                      src={`/api/media/${item.featuredImage}/medium`}
                      srcSet={`/api/media/${item.featuredImage}/thumb 360w, /api/media/${item.featuredImage}/medium 960w`}
                      sizes="(max-width: 359px) 100vw, (max-width: 899px) 50vw, (max-width: 1199px) 33vw, 25vw"
                      alt=""
                      loading="lazy"
                    />
                  ) : (
                    <div className="category-placeholder" aria-hidden="true">
                      ◇
                    </div>
                  )}
                  <div className="category-card-content">
                    {item.badges.length > 0 && (
                      <Typography className="eyebrow">
                        {item.badges.join(" · ")}
                      </Typography>
                    )}
                    <Typography
                      component="h2"
                      variant="h5"
                      sx={{ fontWeight: 700 }}
                    >
                      {item.title}
                    </Typography>
                    {item.shortDescription && (
                      <Typography
                        color="text.secondary"
                        className="category-description"
                      >
                        {plainText(item.shortDescription)}
                      </Typography>
                    )}
                    <span className="category-link">
                      {siteText(
                        editableCopy,
                        "4f34233b8a5a8c29",
                        "مشاهده خدمت",
                      )}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <Box className="state-box">
              <Typography component="h2" variant="h6">
                {page > 1
                  ? siteText(
                      editableCopy,
                      "a24b7729abb27e7d",
                      "در این صفحه خدمتی وجود ندارد.",
                    )
                  : siteText(
                      editableCopy,
                      "5ed8aee56159c693",
                      "هنوز خدمتی منتشر نشده است.",
                    )}
              </Typography>
              <Typography color="text.secondary">
                {siteText(
                  editableCopy,
                  "a5198bd22af33b89",
                  "برای مشاهده خدمات دوباره سر بزنید.",
                )}{" "}
              </Typography>
            </Box>
          )}
          <Stack direction="row" sx={{ gap: 2, mt: 4, alignItems: "center" }}>
            {page > 1 && (
              <Button href={`/services?page=${page - 1}`}>
                {siteText(editableCopy, "9dbaf5f6ec874328", "صفحه قبل")}
              </Button>
            )}
            <Typography>
              {siteText(editableCopy, "ee52adcfb2c171e2", "صفحه")}{" "}
              {page.toLocaleString("fa-IR")}
            </Typography>
            {page * result.limit < result.total && (
              <Button href={`/services?page=${page + 1}`}>
                {siteText(editableCopy, "48d95d7909e36b32", "صفحه بعد")}
              </Button>
            )}
          </Stack>
        </Container>
      </main>
    </PublicShell>
  );
}
