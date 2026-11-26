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
export const generateMetadata = () => staticMetadata("products");
export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const editableCopy = (await getPublicSettings()).siteCopy;
  const query = parseListing("products", await searchParams);
  const page = query.page;
  const result = await cachedFiltered("products", query);
  return (
    <PublicShell>
      <main
        id="main-content"
        className="heritage-page"
        data-heritage="haft-peykar"
      >
        <Container
          className="catalog-listing"
          maxWidth="xl"
          sx={{ py: { xs: 5, md: 8 } }}
        >
          <div className="catalog-heading">
            <Typography className="eyebrow">
              {siteText(editableCopy, "13646e84838c9730", "دنیای بسته‌بندی")}
            </Typography>
            <Typography
              component="h1"
              variant="h3"
              sx={{ fontWeight: 700, mt: 2, mb: 2 }}
            >
              {siteText(editableCopy, "919b7e9d05fa252e", "محصولات")}{" "}
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 5 }}>
              {siteText(
                editableCopy,
                "22cb036413d242d9",
                "راهکارهایی برای معرفی و محافظت از محصول شما.",
              )}{" "}
            </Typography>
            <div className="heritage-story">
              <span>روایت ادبی</span>
              <span>
                هفت گنبد و هفت روایت <i aria-hidden="true">·</i> هفت‌پیکر نظامی
              </span>
              <span className="heritage-story-text">
                در هفت‌پیکر، بهرام گور در هفت گنبد رنگارنگ به هفت روایت گوش
                می‌سپارد.
              </span>
            </div>
          </div>
          <ExhibitionLink type="products" />
          <ListingFilters
            type="products"
            query={query}
            choices={result.choices}
          />
          {result.invalid ? (
            <Box className="state-box" role="alert">
              <Typography>
                {siteText(
                  editableCopy,
                  "bd3f72c13068847a",
                  "فیلتر یا آدرس واردشده معتبر نیست یا دیگر در دسترس نیست.",
                )}{" "}
              </Typography>
              <Button href="/products">
                {siteText(editableCopy, "ec26633aeb43284b", "پاک‌کردن فیلترها")}
              </Button>
            </Box>
          ) : (
            <Typography color="text.secondary" sx={{ mb: 3 }}>
              {result.total.toLocaleString("fa-IR")}{" "}
              {siteText(editableCopy, "27143ad68cebb1a6", "نتیجه")}{" "}
            </Typography>
          )}
          {!result.invalid &&
            (result.items.length ? (
              <div className="category-grid">
                {result.items.map((item) => (
                  <Link
                    key={item.id}
                    href={`/products/${encodeURIComponent(item.slug)}`}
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
                          "e93576f4d4daa96d",
                          "مشاهده محصول",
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
                        "ef510293bd263263",
                        "در این صفحه محصولی وجود ندارد.",
                      )
                    : siteText(
                        editableCopy,
                        "c939a0f93e975e21",
                        "موردی با فیلترهای انتخاب‌شده پیدا نشد.",
                      )}
                </Typography>
                <Typography color="text.secondary">
                  {siteText(
                    editableCopy,
                    "43317e5c49d37975",
                    "برای مشاهده محصولات دوباره سر بزنید.",
                  )}{" "}
                </Typography>
              </Box>
            ))}
          {!result.invalid && (
            <Stack direction="row" sx={{ gap: 2, mt: 4, alignItems: "center" }}>
              {page > 1 && (
                <Button href={listingHref("products", query, page - 1)}>
                  {siteText(editableCopy, "19cc1a5521cd9eff", "صفحه قبل")}{" "}
                </Button>
              )}
              <Typography>
                {siteText(editableCopy, "103e7cb1cc56c5ec", "صفحه")}{" "}
                {page.toLocaleString("fa-IR")}
              </Typography>
              {page < 100 && page * result.limit < result.total && (
                <Button href={listingHref("products", query, page + 1)}>
                  {siteText(editableCopy, "420879f0190982d7", "صفحه بعد")}{" "}
                </Button>
              )}
            </Stack>
          )}
        </Container>
      </main>
    </PublicShell>
  );
}
