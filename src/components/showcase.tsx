"use client";
import { RichContent } from "./rich-content";
import { siteText } from "@/lib/content/site-copy";
import { usePublicCopy } from "./public-copy-provider";
import { useState } from "react";
import {
  Box,
  Button,
  Container,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { AdminShell } from "./shells-client";
import {
  EmptyState,
  ErrorState,
  ExampleDialog,
  GlassCard,
  LoadingState,
  SectionHeading,
} from "./ui";

export function Showcase() {
  const editableCopy = usePublicCopy();
  const [kind, setKind] = useState("box");
  const [errorVisible, setErrorVisible] = useState(true);
  return (
    <Container maxWidth="xl" className="showcase">
      <section className="showcase-intro">
        <Typography className="eyebrow">
          {siteText(
            editableCopy,
            "a6e210576a18e513",
            "سیستم طراحی · نمونه تعاملی",
          )}
        </Typography>
        <Typography component="h1" className="showcase-title">
          {siteText(editableCopy, "3db61a7c83d0318f", "جزئیاتی برای یک")}
          <br />
          <span>
            {siteText(editableCopy, "6daa3e42e4256425", "تجربه روشن‌تر.")}
          </span>
        </Typography>
        <Typography
          component="div"
          color="text.secondary"
          sx={{ maxWidth: 640 }}
        >
          <RichContent
            value={siteText(
              editableCopy,
              "1b89ebae18dc46e3",
              "این صفحه، نمونه قابل بررسی اجزای رابط است. محتوا و داده‌های آن نمایشی هستند و به پنل واقعی یا دیتابیس متصل نیستند.",
            )}
          />
        </Typography>
      </section>
      <section id="components" className="showcase-section">
        <SectionHeading
          eyebrow={siteText(editableCopy, "4067d45103388053", "اجزای پایه")}
          title={siteText(
            editableCopy,
            "25883ed4b4568bfd",
            "ساده، شفاف و کاربردی",
          )}
          description={siteText(
            editableCopy,
            "94423aaa6de919a5",
            "دکمه‌ها، فرم‌ها و پنجره‌ها با رفتار راست‌چین و دسترسی از صفحه‌کلید.",
          )}
        />
        <div className="showcase-grid">
          <GlassCard>
            <Stack spacing={3}>
              <Typography component="h3" variant="h6">
                {siteText(editableCopy, "b43f6a3c1c0aa3b6", "کنترل‌های تعاملی")}
              </Typography>
              <Stack direction="row" sx={{ flexWrap: "wrap", gap: 2 }}>
                <Button variant="contained" href="#states">
                  {siteText(
                    editableCopy,
                    "c744de54cd2c65b0",
                    "مشاهده وضعیت‌ها",
                  )}
                </Button>
                <ExampleDialog />
              </Stack>
              <TextField
                label={siteText(editableCopy, "1dd714c9ee77e343", "نام نمونه")}
                helperText={siteText(
                  editableCopy,
                  "72b557cf930d28df",
                  "این ورودی فقط برای نمایش است.",
                )}
              />
              <TextField
                select
                label={siteText(
                  editableCopy,
                  "487fd61e6cb44d8d",
                  "نوع بسته‌بندی",
                )}
                value={kind}
                onChange={(event) => setKind(event.target.value)}
              >
                <MenuItem value="box">
                  {siteText(editableCopy, "61394b0b031367b0", "جعبه مقوایی")}
                </MenuItem>
                <MenuItem value="bag">
                  {siteText(editableCopy, "cfc7a0c2722ce3d4", "پاکت چندلایه")}
                </MenuItem>
                <MenuItem value="hardbox">
                  {siteText(editableCopy, "abe8d99e306e822a", "هاردباکس")}
                </MenuItem>
              </TextField>
              <TextField
                label={siteText(
                  editableCopy,
                  "0723059ad609de1d",
                  "ایمیل نمونه",
                )}
                type="email"
                placeholder="name@example.com"
                slotProps={{ htmlInput: { dir: "ltr" } }}
                helperText={siteText(
                  editableCopy,
                  "2dc27b3254aca77e",
                  "مقادیر لاتین برای خوانایی چپ‌به‌راست نمایش داده می‌شوند.",
                )}
              />
            </Stack>
          </GlassCard>
          <GlassCard>
            <Stack spacing={2}>
              <Typography className="eyebrow">
                {siteText(editableCopy, "010465ee27cc3f5d", "الهام از متریال")}
              </Typography>
              <Typography component="h3" variant="h5" sx={{ fontWeight: 700 }}>
                {siteText(editableCopy, "c86bfbfec67376d1", "لایه، نور، بافت.")}
              </Typography>
              <Typography component="div" color="text.secondary">
                <RichContent
                  value={siteText(
                    editableCopy,
                    "790e34c52cb80603",
                    "ترکیب سطوح تیره، شیشه نیمه‌شفاف و درخشش ملایم، از دقت و ظرافت جهان چاپ الهام می‌گیرد.",
                  )}
                />
              </Typography>
              <div className="material-sample" aria-hidden="true">
                <div />
                <div />
                <div />
              </div>
              <Typography variant="body2" color="text.secondary">
                {siteText(
                  editableCopy,
                  "9823f24ca07b69f8",
                  "تصویرسازی مفهومی؛ نمونه پروژه واقعی نیست.",
                )}
              </Typography>
            </Stack>
          </GlassCard>
        </div>
      </section>
      <section id="states" className="showcase-section">
        <SectionHeading
          eyebrow={siteText(editableCopy, "4e8dec104a5a1486", "وضعیت‌ها")}
          title={siteText(
            editableCopy,
            "9d248d871a317102",
            "همیشه واضح و قابل فهم",
          )}
        />
        <div className="states-grid">
          <EmptyState
            title={siteText(
              editableCopy,
              "bd30e2aef356321d",
              "هنوز محتوایی وجود ندارد",
            )}
            description={siteText(
              editableCopy,
              "a27fb6255efb9225",
              "پس از افزودن محتوا، نتیجه در این بخش نمایش داده می‌شود.",
            )}
          />
          <LoadingState />
          {errorVisible ? (
            <ErrorState onRetry={() => setErrorVisible(false)} />
          ) : (
            <Box className="state-box" role="status">
              <Typography>
                {siteText(
                  editableCopy,
                  "3077927abe997ec1",
                  "درخواست نمونه دوباره بررسی شد.",
                )}
              </Typography>
              <Button onClick={() => setErrorVisible(true)}>
                {siteText(editableCopy, "9b35421e692565af", "نمایش دوباره خطا")}
              </Button>
            </Box>
          )}
        </div>
      </section>
      <section id="admin-preview" className="showcase-section">
        <SectionHeading
          eyebrow={siteText(editableCopy, "6386aaa26d78d952", "رابط مدیریت")}
          title={siteText(
            editableCopy,
            "21eb493e6a8fc00c",
            "آرام، سبک و خوانا",
          )}
          description={siteText(
            editableCopy,
            "1ad25ad966938a4a",
            "پیش‌نمایش ساختار ظاهری مدیریت؛ بدون ورود یا داده واقعی.",
          )}
        />
        <AdminShell>
          <Typography className="eyebrow">
            {siteText(editableCopy, "f55206afd0281d80", "نمای کلی")}
          </Typography>
          <Typography
            component="h3"
            variant="h5"
            sx={{ mb: 1, fontWeight: 700 }}
          >
            {siteText(
              editableCopy,
              "fd7d5186a17bb778",
              "فضایی روشن برای مدیریت محتوا",
            )}
          </Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>
            {siteText(
              editableCopy,
              "7470a4ba5c48a59e",
              "ساختار و کنترل‌های مدیریتی در تسک‌های بعدی به داده واقعی متصل می‌شوند.",
            )}
          </Typography>
          <GlassCard>
            <Typography sx={{ fontWeight: 700 }}>
              {siteText(editableCopy, "c636e380d378382e", "محتوای نمونه")}
            </Typography>
            <Typography color="text.secondary">
              {siteText(
                editableCopy,
                "219285d36fd8581d",
                "در این مرحله هیچ اطلاعاتی ذخیره نمی‌شود.",
              )}
            </Typography>
          </GlassCard>
        </AdminShell>
      </section>
    </Container>
  );
}
