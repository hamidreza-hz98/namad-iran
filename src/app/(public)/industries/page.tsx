import { ExhibitionLink } from "@/components/exhibition-link";
import { plainText } from "@/lib/content/rich-text";
import { siteText } from "@/lib/content/site-copy";
import { getPublicSettings } from "@/lib/content/settings-cache";
import { staticMetadata } from "@/lib/content/static-metadata";
import Link from "next/link";
import { Box, Button, Container, Stack, Typography } from "@mui/material";
import { PublicShell } from "@/components/shells";
import { listCatalog } from "@/lib/content/catalog";
export const dynamic = "force-dynamic";
export const generateMetadata = () => staticMetadata("industries");
export default async function IndustriesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const editableCopy = (await getPublicSettings()).siteCopy;
  const params = await searchParams;
  const raw = typeof params.page === "string" ? params.page : "1";
  const page = /^[1-9]\d{0,3}$/.test(raw) ? Number(raw) : 1;
  const result = await listCatalog("industries", page, true);
  return (
    <PublicShell>
      <main
        id="main-content"
        className="heritage-page"
        data-heritage="gol-o-bolbol"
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
                "14a173a652e2b1ed",
                "راهکارهای بسته‌بندی",
              )}
            </Typography>
            <Typography
              component="h1"
              variant="h3"
              sx={{ fontWeight: 700, mt: 2, mb: 2 }}
            >
              {siteText(editableCopy, "e1a8530c40a0e662", "صنایع")}{" "}
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 5 }}>
              {siteText(
                editableCopy,
                "f3209755e20d7dc0",
                "صنایع ثبت‌شده و راهکارهای مرتبط را مشاهده کنید.",
              )}{" "}
            </Typography>
            <div className="heritage-story">
              <span>روایت ادبی</span>
              <span>
                گل و بلبل <i aria-hidden="true">·</i> غزل حافظ
              </span>
              <span className="heritage-story-text">
                در غزل حافظ، گل و بلبل از تصویرهای آشنای عشق و باغ‌اند.
              </span>
            </div>
          </div>
          <ExhibitionLink type="industries" />
          {result.items.length ? (
            <div className="category-grid">
              {result.items.map((item) => (
                <Link
                  key={item.id}
                  href={`/industries/${encodeURIComponent(item.slug)}`}
                  className="category-card"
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
                        "cb0007e86516e4c8",
                        "مشاهده صنعت",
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
                      "48b8bb76380ae337",
                      "در این صفحه صنعتی وجود ندارد.",
                    )
                  : siteText(
                      editableCopy,
                      "87a180f706f3cdb2",
                      "هنوز صنعتی منتشر نشده است.",
                    )}
              </Typography>
              <Typography color="text.secondary">
                {siteText(
                  editableCopy,
                  "a20a91f5457e584b",
                  "برای مشاهده صنایع موجود دوباره سر بزنید.",
                )}{" "}
              </Typography>
            </Box>
          )}
          <Stack direction="row" sx={{ gap: 2, mt: 4, alignItems: "center" }}>
            {page > 1 && (
              <Button href={`/industries?page=${page - 1}`}>
                {siteText(editableCopy, "9df54760a5cd46d4", "صفحه قبل")}
              </Button>
            )}
            <Typography>
              {siteText(editableCopy, "e6bc500c619ca5f1", "صفحه")}{" "}
              {page.toLocaleString("fa-IR")}
            </Typography>
            {page * result.limit < result.total && (
              <Button href={`/industries?page=${page + 1}`}>
                {siteText(editableCopy, "0566c7be7e1b2d86", "صفحه بعد")}
              </Button>
            )}
          </Stack>
        </Container>
      </main>
    </PublicShell>
  );
}
