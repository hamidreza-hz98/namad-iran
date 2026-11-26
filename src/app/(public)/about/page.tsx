import { StoryHero } from "@/components/story-hero";
import { RichContent } from "@/components/rich-content";
import { siteText } from "@/lib/content/site-copy";
import { Container, Typography, Button } from "@mui/material";
import { PublicShell } from "@/components/shells";
import { getPublicSettings } from "@/lib/content/settings-cache";
import { staticMetadata } from "@/lib/content/static-metadata";
export const dynamic = "force-dynamic";
export const generateMetadata = () => staticMetadata("about");
export default async function About() {
  const editableCopy = (await getPublicSettings()).siteCopy;
  const { about } = await getPublicSettings();
  return (
    <PublicShell>
      <main
        id="main-content"
        className="heritage-page"
        data-heritage="golestan"
      >
        <Container maxWidth="lg" sx={{ py: { xs: 7, md: 12 } }}>
          <StoryHero scene="shirin-farhad">
            <Typography className="eyebrow">
              {siteText(editableCopy, "42ffb8cea2213293", "داستان نماد ایران")}
            </Typography>
            <Typography
              component="h1"
              variant="h3"
              sx={{ fontWeight: 700, mt: 2 }}
            >
              {about.title ||
                siteText(editableCopy, "e3fd7da62a4ce04e", "درباره نماد ایران")}
            </Typography>
            {about.description ? (
              <Typography
                component="div"
                className="static-copy"
                color="text.secondary"
              >
                <RichContent value={about.description} />
              </Typography>
            ) : (
              <Typography className="static-copy" color="text.secondary">
                {siteText(
                  editableCopy,
                  "69c083c0d4c6e260",
                  "اطلاعات تکمیلی درباره مجموعه به‌زودی منتشر می‌شود.",
                )}{" "}
              </Typography>
            )}
            <Button variant="outlined" href="/contact" sx={{ mt: 3 }}>
              {siteText(
                editableCopy,
                "eabdc39a18a950e2",
                "راه‌های ارتباطی",
              )}{" "}
            </Button>
          </StoryHero>
        </Container>
      </main>
    </PublicShell>
  );
}
