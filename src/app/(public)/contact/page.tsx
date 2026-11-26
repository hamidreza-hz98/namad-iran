import { StoryHero } from "@/components/story-hero";
import { RichContent } from "@/components/rich-content";
import { siteText } from "@/lib/content/site-copy";
import { InboundForm } from "@/components/inbound-form";
import { Container, Typography, Button, Stack } from "@mui/material";
import { PublicShell } from "@/components/shells";
import { getPublicSettings } from "@/lib/content/settings-cache";
import { staticMetadata } from "@/lib/content/static-metadata";
import {
  safeEmail,
  safeExternalUrl,
  safePhone,
} from "@/lib/content/safe-links";
export const dynamic = "force-dynamic";
export const generateMetadata = () => staticMetadata("contact");
export default async function Contact() {
  const editableCopy = (await getPublicSettings()).siteCopy;
  const { contact } = await getPublicSettings();
  const phone = safePhone(contact.phone),
    email = safeEmail(contact.email),
    map = safeExternalUrl(contact.mapUrl),
    legacy = safeExternalUrl(contact.messengerUrl);
  const messengers = contact.messengers.filter(
    (item) => item.label && safeExternalUrl(item.url),
  );
  const hasInfo =
    phone ||
    email ||
    map ||
    legacy ||
    messengers.length ||
    contact.address ||
    contact.hours;
  return (
    <PublicShell>
      <main id="main-content" className="heritage-page" data-heritage="ney">
        <Container maxWidth="lg" sx={{ py: { xs: 7, md: 12 } }}>
          <StoryHero scene="leyli-majnun">
            <Typography className="eyebrow">
              {siteText(
                editableCopy,
                "6abe49d154699df4",
                "گفت‌وگو با نماد ایران",
              )}
            </Typography>
            <Typography
              component="h1"
              variant="h3"
              sx={{ fontWeight: 700, mt: 2 }}
            >
              {contact.title ||
                siteText(editableCopy, "b09207e564e72593", "تماس با ما")}
            </Typography>
            {contact.description && (
              <Typography
                component="div"
                className="static-copy"
                color="text.secondary"
              >
                <RichContent value={contact.description} />
              </Typography>
            )}
          </StoryHero>
          <div className="static-hero">
            <div className="contact-grid">
              {phone && (
                <div className="contact-card">
                  <Typography component="h2" variant="h6">
                    {siteText(editableCopy, "fcea460926d8c67e", "تلفن")}{" "}
                  </Typography>
                  <a dir="ltr" href={`tel:${phone}`}>
                    {contact.phone}
                  </a>
                </div>
              )}
              {email && (
                <div className="contact-card">
                  <Typography component="h2" variant="h6">
                    {siteText(editableCopy, "9d2827f212e2e389", "ایمیل")}{" "}
                  </Typography>
                  <a dir="ltr" href={`mailto:${email}`}>
                    {email}
                  </a>
                </div>
              )}
              {contact.address && (
                <div className="contact-card">
                  <Typography component="h2" variant="h6">
                    {siteText(editableCopy, "a1e1377927e5c52d", "نشانی")}{" "}
                  </Typography>
                  <Typography sx={{ whiteSpace: "pre-wrap" }}>
                    {contact.address}
                  </Typography>
                  {map && (
                    <Button
                      href={map}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {siteText(
                        editableCopy,
                        "3798cb40089089bf",
                        "مشاهده مسیر",
                      )}{" "}
                    </Button>
                  )}
                </div>
              )}
              {!contact.address && map && (
                <div className="contact-card">
                  <Typography component="h2" variant="h6">
                    {siteText(
                      editableCopy,
                      "a46cc5db9ecd92f3",
                      "مسیریابی",
                    )}{" "}
                  </Typography>
                  <Button href={map} target="_blank" rel="noopener noreferrer">
                    {siteText(
                      editableCopy,
                      "053bc98665c877aa",
                      "مشاهده نقشه",
                    )}{" "}
                  </Button>
                </div>
              )}
              {contact.hours && (
                <div className="contact-card">
                  <Typography component="h2" variant="h6">
                    {siteText(
                      editableCopy,
                      "495236a71f9c2144",
                      "ساعات پاسخ‌گویی",
                    )}{" "}
                  </Typography>
                  <Typography sx={{ whiteSpace: "pre-wrap" }}>
                    {contact.hours}
                  </Typography>
                </div>
              )}
              {(messengers.length > 0 || legacy) && (
                <div className="contact-card">
                  <Typography component="h2" variant="h6">
                    {siteText(
                      editableCopy,
                      "bfab8f0b018d6637",
                      "پیام‌رسان‌ها",
                    )}{" "}
                  </Typography>
                  <Stack spacing={1}>
                    {messengers.map((m, i) => (
                      <a
                        key={`${m.url}-${i}`}
                        href={safeExternalUrl(m.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {m.label}
                      </a>
                    ))}
                    {legacy && (
                      <a
                        href={legacy}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {siteText(
                          editableCopy,
                          "ad9839f3d1bb9674",
                          "پیام‌رسان",
                        )}{" "}
                      </a>
                    )}
                  </Stack>
                </div>
              )}
            </div>
            {!hasInfo && (
              <div className="state-box">
                <Typography>
                  {siteText(
                    editableCopy,
                    "99265fd670102507",
                    "راه ارتباطی هنوز ثبت نشده است.",
                  )}
                </Typography>
              </div>
            )}
            <section className="contact-form-section">
              <Typography
                component="h2"
                variant="h4"
                sx={{ fontWeight: 700, mb: 2 }}
              >
                {siteText(
                  editableCopy,
                  "fa7361dfe75fdaa5",
                  "برای ما پیام بگذارید",
                )}{" "}
              </Typography>
              <Typography color="text.secondary" sx={{ mb: 3 }}>
                {siteText(
                  editableCopy,
                  "f421a6b16f3a4e7d",
                  "پیام خود را از اینجا برای بررسی ارسال کنید.",
                )}{" "}
              </Typography>
              <InboundForm type="contact" />
              <Stack direction="row" sx={{ flexWrap: "wrap", gap: 2, mt: 3 }}>
                <Button href="/consultation" variant="outlined">
                  {siteText(
                    editableCopy,
                    "c3babae2e4c582cb",
                    "درخواست مشاوره تخصصی",
                  )}{" "}
                </Button>
                <Button href="/inquiry" variant="outlined">
                  {siteText(
                    editableCopy,
                    "278628e4dbc8b1f7",
                    "درخواست استعلام",
                  )}{" "}
                </Button>
              </Stack>
            </section>
          </div>
        </Container>
      </main>
    </PublicShell>
  );
}
