import { StoryHero } from "@/components/story-hero";
import { RichContent } from "@/components/rich-content";
import { FaqItem } from "@/components/faq-item";
import { siteText } from "@/lib/content/site-copy";
import { Container, Typography, Button } from "@mui/material";
import { PublicShell } from "@/components/shells";
import { getPublicSettings } from "@/lib/content/settings-cache";
import { staticMetadata } from "@/lib/content/static-metadata";
export const dynamic = "force-dynamic";
export const generateMetadata = () => staticMetadata("faq");
export default async function FAQ() {
  const editableCopy = (await getPublicSettings()).siteCopy;
  const { faqs } = await getPublicSettings();
  const active = faqs
    .filter((faq) => faq.active && faq.question && faq.answer)
    .sort((a, b) => a.order - b.order || a.question.localeCompare(b.question));
  return (
    <PublicShell>
      <main
        id="main-content"
        className="heritage-page"
        data-heritage="haft-peykar"
      >
        <Container maxWidth="md" sx={{ py: { xs: 7, md: 12 } }}>
          <StoryHero scene="thousand-nights">
            <Typography className="eyebrow">
              {siteText(editableCopy, "c7c95f1a6afc031b", "پاسخ پرسش‌های شما")}
            </Typography>
            <Typography
              component="h1"
              variant="h3"
              sx={{ fontWeight: 700, mt: 2, mb: 5 }}
            >
              {siteText(editableCopy, "aba9e95519d2298a", "سوالات متداول")}{" "}
            </Typography>
          </StoryHero>
          {active.length ? (
            <div className="faq-list">
              {active.map((faq, index) => (
                <FaqItem
                  question={faq.question}
                  key={`${faq.question}-${index}`}
                >
                  <RichContent value={faq.answer} />
                </FaqItem>
              ))}
            </div>
          ) : (
            <div className="state-box">
              <Typography>
                {siteText(
                  editableCopy,
                  "d8e80229c531d4ce",
                  "هنوز پرسشی ثبت نشده است.",
                )}
              </Typography>
              <Button href="/contact" sx={{ mt: 2 }}>
                {siteText(
                  editableCopy,
                  "8dbc5ac7daf92e58",
                  "راه‌های ارتباطی",
                )}{" "}
              </Button>
            </div>
          )}
        </Container>
      </main>
    </PublicShell>
  );
}
