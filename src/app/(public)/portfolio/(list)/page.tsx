import { ExhibitionLink } from "@/components/exhibition-link";
import { plainText } from "@/lib/content/rich-text";
import { siteText } from "@/lib/content/site-copy";
import { getPublicSettings } from "@/lib/content/settings-cache";
import { ListingFilters } from "@/components/listing-filters";
import { cachedFiltered } from "@/lib/content/listing-cache";
import { listingHref, parseListing } from "@/lib/content/listing-query";
import { staticMetadata } from "@/lib/content/static-metadata";
import Link from "next/link";
import { Box, Button, Container, Stack, Typography } from "@mui/material";
import { PublicShell } from "@/components/shells";
export const dynamic = "force-dynamic";
export const generateMetadata = () => staticMetadata("portfolio");
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const editableCopy = (await getPublicSettings()).siteCopy;
  const query = parseListing("portfolio", await searchParams);
  const page = query.page;
  const result = await cachedFiltered("portfolio", query);
  return (
    <PublicShell>
      <main
        id="main-content"
        className="heritage-page"
        data-heritage="golestan"
      >
        <Container
          className="catalog-listing"
          maxWidth="xl"
          sx={{ py: { xs: 5, md: 8 } }}
        >
          <div className="catalog-heading">
            <Typography className="eyebrow">
              {siteText(
                editableCopy,
                "57942782652768c4",
                "پروژه‌های نماد ایران",
              )}
            </Typography>
            <Typography
              component="h1"
              variant="h3"
              sx={{ fontWeight: 700, mt: 2, mb: 2 }}
            >
              {siteText(editableCopy, "1d5cc1d12bd202a4", "نمونه‌کارها")}{" "}
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 5 }}>
              {siteText(
                editableCopy,
                "8fe1490c19d50495",
                "روایت‌هایی از ایده تا بسته‌بندی.",
              )}{" "}
            </Typography>
            <div className="heritage-story">
              <span>روایت ادبی</span>
              <span>
                باغ و حکایت‌های دوستی <i aria-hidden="true">·</i> گلستان سعدی
              </span>
              <span className="heritage-story-text">
                سعدی در گلستان، حکایت‌های زندگی را در هشت باب گرد آورده است.
              </span>
            </div>
          </div>
          <ExhibitionLink type="portfolio" />
          <ListingFilters
            type="portfolio"
            query={query}
            choices={result.choices}
          />
          {result.invalid ? (
            <Box className="state-box" role="alert">
              <Typography>
                {siteText(
                  editableCopy,
                  "7581d87143877593",
                  "فیلتر یا آدرس واردشده معتبر نیست یا دیگر در دسترس نیست.",
                )}{" "}
              </Typography>
              <Button href="/portfolio">
                {siteText(editableCopy, "313c18c86700ae8a", "پاک‌کردن فیلترها")}
              </Button>
            </Box>
          ) : (
            <Typography color="text.secondary" sx={{ mb: 3 }}>
              {result.total.toLocaleString("fa-IR")}{" "}
              {siteText(editableCopy, "dce28a566626f2a0", "نتیجه")}{" "}
            </Typography>
          )}
          {!result.invalid &&
            (result.items.length ? (
              <div className="category-grid">
                {result.items.map((item) => (
                  <Link
                    key={item.id}
                    href={`/portfolio/${encodeURIComponent(item.slug)}`}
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
                          "a5e1980cf05fd9b6",
                          "مشاهده پروژه",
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
                        "e77a63a1b05a8104",
                        "در این صفحه نمونه‌کاری وجود ندارد.",
                      )
                    : siteText(
                        editableCopy,
                        "943b03709f732ba1",
                        "موردی با فیلترهای انتخاب‌شده پیدا نشد.",
                      )}
                </Typography>
              </Box>
            ))}
          {!result.invalid && (
            <Stack direction="row" sx={{ gap: 2, mt: 4, alignItems: "center" }}>
              {page > 1 && (
                <Button href={listingHref("portfolio", query, page - 1)}>
                  {siteText(editableCopy, "04cd927fc8cefbaa", "صفحه قبل")}{" "}
                </Button>
              )}
              <Typography>
                {siteText(editableCopy, "c2cdfbd5d0a5a8c5", "صفحه")}{" "}
                {page.toLocaleString("fa-IR")}
              </Typography>
              {page < 100 && page * result.limit < result.total && (
                <Button href={listingHref("portfolio", query, page + 1)}>
                  {siteText(editableCopy, "cda40d4d44b6037f", "صفحه بعد")}{" "}
                </Button>
              )}
            </Stack>
          )}
        </Container>
      </main>
    </PublicShell>
  );
}
