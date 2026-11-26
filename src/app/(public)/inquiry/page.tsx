import { StoryHero } from "@/components/story-hero";
import { staticMetadata } from "@/lib/content/static-metadata";
import { siteText } from "@/lib/content/site-copy";
import { getPublicSettings } from "@/lib/content/settings-cache";
import { Container, Typography } from "@mui/material";
import { PublicShell } from "@/components/shells";
import { InboundForm } from "@/components/inbound-form";
import { cachedFormChoices } from "@/lib/content/inbound-cache";
import { resolveFormPreset } from "@/lib/content/form-preset";
export const dynamic = "force-dynamic";
export const generateMetadata = () => staticMetadata("inquiry");
export default async function Inquiry({
  searchParams,
}: {
  searchParams: Promise<{
    product?: string | string[];
    service?: string | string[];
  }>;
}) {
  const editableCopy = (await getPublicSettings()).siteCopy;
  const preset = await resolveFormPreset(await searchParams);
  const choices = await cachedFormChoices();
  return (
    <PublicShell>
      <main
        id="main-content"
        className="heritage-page"
        data-heritage="haft-peykar"
      >
        <Container maxWidth="md" sx={{ py: { xs: 7, md: 12 } }}>
          <StoryHero scene="seven-pavilions">
            <Typography className="eyebrow">
              {siteText(editableCopy, "1c3a379332456d6b", "شروع همکاری")}
            </Typography>
            <Typography
              component="h1"
              variant="h3"
              sx={{ fontWeight: 700, mt: 2, mb: 2 }}
            >
              {siteText(
                editableCopy,
                "1b6c38ceed7c6a75",
                "درخواست استعلام",
              )}{" "}
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 4 }}>
              {siteText(
                editableCopy,
                "882b038a43bf57a2",
                "جزئیات پروژه را برای بررسی با ما در میان بگذارید.",
              )}{" "}
            </Typography>
          </StoryHero>
          <InboundForm type="inquiry" choices={choices} preset={preset} />
        </Container>
      </main>
    </PublicShell>
  );
}
