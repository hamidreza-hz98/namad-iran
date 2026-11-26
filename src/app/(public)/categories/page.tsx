import { plainText } from "@/lib/content/rich-text";
import { siteText } from "@/lib/content/site-copy";
import { getPublicSettings } from "@/lib/content/settings-cache";
import { staticMetadata } from "@/lib/content/static-metadata";
import Link from "next/link";
import { Box, Button, Container, Stack, Typography } from "@mui/material";
import { PublicShell } from "@/components/shells";
import { listCatalog } from "@/lib/content/catalog";
export const dynamic = "force-dynamic";
export const generateMetadata = () => staticMetadata("categories");
export default async function CategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const editableCopy = (await getPublicSettings()).siteCopy;
  const params = await searchParams;
  const raw = typeof params.page === "string" ? params.page : "1";
  const page = /^[1-9]\d{0,3}$/.test(raw) ? Number(raw) : 1;
  const result = await listCatalog("categories", page, true);
  return (
    <PublicShell>
      <main id="main-content" className="heritage-page" data-heritage="simorgh">
        <Container
          className="catalog-listing"
          maxWidth="xl"
          sx={{ py: { xs: 5, md: 8 } }}
        >
          <div className="catalog-heading">
            <Typography className="eyebrow">
              {siteText(
                editableCopy,
                "06ecb26ea576e48a",
                "راهکارهای بسته‌بندی",
              )}
            </Typography>
            <Typography
              component="h1"
              variant="h3"
              sx={{ fontWeight: 700, mt: 2, mb: 2 }}
            >
              {siteText(editableCopy, "84901a7227f104b6", "دسته‌بندی‌ها")}{" "}
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 5 }}>
              {siteText(
                editableCopy,
                "8985457c5cf3b852",
                "مسیر مناسب برای آشنایی با انواع بسته‌بندی را انتخاب کنید.",
              )}{" "}
            </Typography>
            <div className="heritage-story">
              <span>روایت ادبی</span>
              <span>
                سیمرغ و زال <i aria-hidden="true">·</i> شاهنامهٔ فردوسی
              </span>
              <span className="heritage-story-text">
                در شاهنامه، سیمرغ زال را می‌پرورد و هنگام دشواری به یاری او
                می‌آید.
              </span>
            </div>
          </div>
          {result.items.length ? (
            <div className="category-grid">
              {result.items.map((item) => (
                <Link
                  key={item.id}
                  href={`/categories/${encodeURIComponent(item.slug)}`}
                  className={`category-card category-motion category-motion-${item.motionVariant}`}
                >
                  {item.image ? (
                    <Box
                      component="img"
                      src={`/api/media/${item.image}/medium`}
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
                    {item.description && (
                      <Typography
                        color="text.secondary"
                        className="category-description"
                      >
                        {plainText(item.description)}
                      </Typography>
                    )}
                    <span className="category-link">
                      {siteText(
                        editableCopy,
                        "f8e86a2458c448db",
                        "مشاهده دسته‌بندی",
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
                      "ddae02fe149a28f9",
                      "در این صفحه دسته‌ای وجود ندارد.",
                    )
                  : siteText(
                      editableCopy,
                      "3d0159a625049d87",
                      "هنوز دسته‌بندی‌ای منتشر نشده است.",
                    )}
              </Typography>
              <Typography color="text.secondary">
                {siteText(
                  editableCopy,
                  "0a60957c03a880ce",
                  "برای مشاهده دسته‌های موجود دوباره سر بزنید.",
                )}{" "}
              </Typography>
            </Box>
          )}
          <Stack direction="row" sx={{ gap: 2, mt: 4, alignItems: "center" }}>
            {page > 1 && (
              <Button href={`/categories?page=${page - 1}`}>
                {siteText(editableCopy, "ef23dea31d3f0d61", "صفحه قبل")}
              </Button>
            )}
            <Typography>
              {siteText(editableCopy, "1a5be158ef09a808", "صفحه")}{" "}
              {page.toLocaleString("fa-IR")}
            </Typography>
            {page * result.limit < result.total && (
              <Button href={`/categories?page=${page + 1}`}>
                {siteText(editableCopy, "084e7e87751edbbf", "صفحه بعد")}
              </Button>
            )}
          </Stack>
        </Container>
      </main>
    </PublicShell>
  );
}
