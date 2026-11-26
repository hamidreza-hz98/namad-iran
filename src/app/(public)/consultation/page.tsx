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
export const generateMetadata = () => staticMetadata("consultation");
export default async function Consultation({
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
              {siteText(
                editableCopy,
                "bc313177aa5d1ca5",
                "همراه شما از ایده تا اجرا",
              )}
            </Typography>
            <Typography
              component="h1"
              variant="h3"
              sx={{ fontWeight: 700, mt: 2, mb: 2 }}
            >
              {siteText(
                editableCopy,
                "809f3cededc21181",
                "درخواست مشاوره تخصصی",
              )}{" "}
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 4 }}>
              {siteText(
                editableCopy,
                "12999b84de307ab1",
                "نوع محصول، صنعت و نیازتان را برای ما بنویسید.",
              )}{" "}
            </Typography>
          </StoryHero>
          <InboundForm type="consultation" choices={choices} preset={preset} />
        </Container>
      </main>
    </PublicShell>
  );
}
