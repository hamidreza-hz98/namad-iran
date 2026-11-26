import { StoryHero } from "@/components/story-hero";
import { plainText } from "@/lib/content/rich-text";
import { staticMetadata } from "@/lib/content/static-metadata";
import { siteText } from "@/lib/content/site-copy";
import { getPublicSettings } from "@/lib/content/settings-cache";
import Link from "next/link";
import { Box, Button, Container, Stack, Typography } from "@mui/material";
import { PublicShell } from "@/components/shells";
import { SearchBox } from "@/components/search-box";
import { cachedSearch } from "@/lib/content/search-cache";
import { searchTerms } from "@/lib/content/search-normalize";
export const dynamic = "force-dynamic";
export const generateMetadata = () => staticMetadata("search");

const paths = {
  category: "categories",
  product: "products",
  project: "portfolio",
  service: "services",
} as const;
export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; page?: string | string[] }>;
}) {
  const editableCopy = (await getPublicSettings()).siteCopy;
  const labels = {
    category: siteText(editableCopy, "0737269d75bd06ea", "دسته‌بندی"),
    product: siteText(editableCopy, "d19807bcf0ddb372", "محصول"),
    project: siteText(editableCopy, "f56f58d5be16e472", "نمونه‌کار"),
    service: siteText(editableCopy, "571c23f2766bb840", "خدمت"),
  } as const;
  const params = await searchParams,
    query = typeof params.q === "string" ? params.q : "",
    page =
      typeof params.page === "string" && /^(?:[1-9]|10)$/.test(params.page)
        ? Number(params.page)
        : 1;
  const valid = searchTerms(query).length > 0;
  let result: Awaited<ReturnType<typeof cachedSearch>> | null = null,
    failed = false;
  if (valid)
    try {
      result = await cachedSearch(query, page);
    } catch {
      failed = true;
    }
  return (
    <PublicShell>
      <main
        id="main-content"
        className="heritage-page"
        data-heritage="gol-o-bolbol"
      >
        <Container maxWidth="lg" sx={{ py: { xs: 7, md: 12 } }}>
          <StoryHero scene="birds">
            <Typography className="eyebrow">
              {siteText(editableCopy, "77a14d3e0f130dca", "کشف مجموعه")}
            </Typography>
            <Typography
              component="h1"
              variant="h3"
              sx={{ fontWeight: 700, mt: 2, mb: 4 }}
            >
              {siteText(editableCopy, "3faefffa17e72122", "جست‌وجو")}{" "}
            </Typography>
          </StoryHero>
          <Box sx={{ maxWidth: 600, mb: 4 }}>
            <SearchBox />
          </Box>
          {!valid ? (
            <Box className="state-box">
              <Typography>
                {siteText(
                  editableCopy,
                  "e38684b1dc3a6567",
                  "برای جست‌وجو دست‌کم دو حرف از هر واژه را وارد کنید.",
                )}{" "}
              </Typography>
            </Box>
          ) : failed ? (
            <Box className="state-box" role="alert">
              <Typography>
                {siteText(
                  editableCopy,
                  "288f0f0e153128ef",
                  "جست‌وجو موقتاً در دسترس نیست. لطفاً دوباره تلاش کنید.",
                )}{" "}
              </Typography>
              <Button href={`/search?q=${encodeURIComponent(query)}`}>
                {siteText(editableCopy, "f56594d991ef2d8a", "تلاش دوباره")}{" "}
              </Button>
            </Box>
          ) : result?.items.length ? (
            <>
              <Typography color="text.secondary" sx={{ mb: 3 }}>
                {result.total.toLocaleString("fa-IR")}{" "}
                {siteText(editableCopy, "5047a420b8c6487e", "نتیجه برای «")}
                {query}»
              </Typography>
              <div className="search-results">
                {result.items.map((item) => (
                  <Link
                    key={`${item.type}-${item.id}`}
                    className="search-result"
                    href={`/${paths[item.type]}/${encodeURIComponent(item.slug)}`}
                  >
                    {item.image ? (
                      <Box
                        component="img"
                        className="search-result-image"
                        src={`/api/media/${encodeURIComponent(item.image)}/thumb`}
                        alt=""
                        loading="lazy"
                      />
                    ) : (
                      <span
                        className="search-result-image search-option-placeholder"
                        aria-hidden="true"
                      >
                        ✳
                      </span>
                    )}
                    <div className="search-result-copy">
                      <Typography className="eyebrow">
                        {labels[item.type]}
                      </Typography>
                      <Typography component="h2" variant="h6">
                        {item.title}
                      </Typography>
                      {item.description && (
                        <Typography
                          color="text.secondary"
                          className="search-result-description"
                        >
                          {plainText(item.description)}
                        </Typography>
                      )}
                    </div>
                    <span className="search-result-arrow" aria-hidden="true">
                      ↖
                    </span>
                  </Link>
                ))}
              </div>
            </>
          ) : (
            <Box className="state-box">
              <Typography>
                {siteText(editableCopy, "1286f98e86bcf7e1", "نتیجه‌ای برای «")}
                {query}
                {siteText(editableCopy, "c3a7e6e7179d20f5", "» پیدا نشد.")}
              </Typography>
              <Typography color="text.secondary">
                {siteText(
                  editableCopy,
                  "7b537c5ad18d0928",
                  "واژه دیگری را امتحان کنید.",
                )}{" "}
              </Typography>
            </Box>
          )}
          {result && (
            <Stack direction="row" sx={{ gap: 2, mt: 4, alignItems: "center" }}>
              {page > 1 && (
                <Button
                  href={`/search?q=${encodeURIComponent(query)}&page=${page - 1}`}
                >
                  {siteText(editableCopy, "579d647e3f80a84c", "صفحه قبل")}{" "}
                </Button>
              )}
              <Typography>
                {siteText(editableCopy, "1c794c54722cf7a9", "صفحه")}{" "}
                {page.toLocaleString("fa-IR")}
              </Typography>
              {page < 10 && page * result.limit < result.total && (
                <Button
                  href={`/search?q=${encodeURIComponent(query)}&page=${page + 1}`}
                >
                  {siteText(editableCopy, "0991175aa99a4efb", "صفحه بعد")}{" "}
                </Button>
              )}
            </Stack>
          )}
        </Container>
      </main>
    </PublicShell>
  );
}
