"use client";
import { useEffect, useState } from "react";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useUnsavedChanges } from "./use-unsaved-changes";
import { GlassCard } from "./ui";
import { HomeVideoManager } from "./home-video-manager";
import { SiteCopyManager } from "./site-copy-manager";
import { MediaPicker } from "./media-picker";
import { RichTextField } from "./rich-text-editor";
import type { Settings } from "@/lib/content/settings";
import { homeCopyFields, type HomeCopyKey } from "@/lib/content/home-copy";
import { pageNames, type StaticPage } from "@/lib/content/settings-shared";

type SectionKey =
  "home" | "about" | "contact" | "navigation" | "faqs" | "logos" | "seo";

function SettingsSection({
  title,
  expanded,
  onChange,
  children,
}: {
  title: string;
  expanded: boolean;
  onChange: (expanded: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <Accordion
      disableGutters
      expanded={expanded}
      onChange={(_, next) => onChange(next)}
      className="settings-section"
    >
      <AccordionSummary expandIcon={<span aria-hidden="true">⌄</span>}>
        <Typography component="span" variant="h6">
          {title}
        </Typography>
      </AccordionSummary>
      <AccordionDetails>
        <Stack spacing={2}>{children}</Stack>
      </AccordionDetails>
    </Accordion>
  );
}

export function SettingsManager() {
  const [form, setForm] = useState<Settings | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [seoPage, setSeoPage] = useState<StaticPage>("home");
  const [reload, setReload] = useState(0);
  const [openSections, setOpenSections] = useState<SectionKey[]>([]);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  function toggleSection(key: SectionKey, open: boolean) {
    setOpenSections((previous) =>
      open
        ? [...new Set([...previous, key])]
        : previous.filter((item) => item !== key),
    );
  }
  function sectionProps(key: SectionKey) {
    return {
      expanded: openSections.includes(key),
      onChange: (open: boolean) => toggleSection(key, open),
    };
  }
  const { reset: resetUnsaved } = useUnsavedChanges(form);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/settings", {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        resetUnsaved(data);
        setForm(data);
        setError("");
      })
      .catch((e) => {
        if (e.name !== "AbortError")
          setError(e.message || "دریافت تنظیمات ممکن نشد.");
      });
    return () => controller.abort();
  }, [reload, resetUnsaved]);
  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!form) return;
    setBusy(true);
    setError("");
    setNotice("");
    setFields({});
    try {
      const response = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) {
        setFields(data.fields || {});
        const sections: SectionKey[] = [];
        for (const key of Object.keys(data.fields || {})) {
          if (key.startsWith("home") || key.startsWith("homeCopy"))
            sections.push("home");
          else if (key.startsWith("about")) sections.push("about");
          else if (key.startsWith("contact")) sections.push("contact");
          else if (key.startsWith("navigation") || key.startsWith("footer"))
            sections.push("navigation");
          else if (key.startsWith("faqs")) sections.push("faqs");
          else if (key.startsWith("logos")) sections.push("logos");
          else if (key.startsWith("staticSeo")) sections.push("seo");
        }
        setOpenSections((previous) => [...new Set([...previous, ...sections])]);
        const faqError = Object.keys(data.fields || {}).find((key) =>
          /^faqs\.\d+/.test(key),
        );
        if (faqError) setOpenFaq(Number(faqError.split(".")[1]));
        throw new Error(data.error || "ذخیره ممکن نشد.");
      }
      resetUnsaved(data);
      setForm(data);
      setNotice("تنظیمات ذخیره شد.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "ذخیره ممکن نشد.");
    } finally {
      setBusy(false);
    }
  }
  if (!form)
    return (
      <Stack spacing={2}>
        <Typography component="h1" variant="h4">
          تنظیمات سایت
        </Typography>
        {error ? (
          <Alert
            severity="error"
            action={
              <Button onClick={() => setReload(reload + 1)}>تلاش دوباره</Button>
            }
          >
            {error}
          </Alert>
        ) : (
          <Typography>در حال بارگذاری…</Typography>
        )}
      </Stack>
    );
  const field = (key: string) => ({
    error: !!fields[key],
    helperText: fields[key] || undefined,
  });
  return (
    <Box component="form" onSubmit={save}>
      <Stack spacing={3}>
        <Box>
          <Typography className="eyebrow">مدیریت محتوا</Typography>
          <Typography
            component="h1"
            variant="h4"
            sx={{ fontWeight: 700, mt: 1 }}
          >
            تنظیمات سایت
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1 }}>
            فقط اطلاعات تأییدشده و راه‌های ارتباطی پاسخ‌گو را ثبت کنید.
          </Typography>
        </Box>
        {notice && <Alert severity="success">{notice}</Alert>}
        {error && (
          <Alert severity="error">
            {error}
            {Object.entries(fields).map(([key, value]) => (
              <Typography key={key} variant="body2" dir="auto">
                {key}: {value}
              </Typography>
            ))}
          </Alert>
        )}
        <Typography color="text.secondary">
          بخش موردنظر را باز کنید؛ دکمه ذخیره، تغییرات همه بخش‌ها را ثبت می‌کند.
        </Typography>
        <SettingsSection title="صفحه اصلی و ویدئو" {...sectionProps("home")}>
          <GlassCard>
            <Stack spacing={2}>
              <Typography component="h2" variant="h5">
                صفحه اصلی
              </Typography>
              <TextField
                label="عنوان اصلی"
                value={form.home.title}
                {...field("home.title")}
                onChange={(e) =>
                  setForm({
                    ...form,
                    home: { ...form.home, title: e.target.value },
                  })
                }
              />
              <RichTextField
                label="توضیح اصلی"
                multiline
                minRows={3}
                value={form.home.description}
                {...field("home.description")}
                onChange={(e) =>
                  setForm({
                    ...form,
                    home: { ...form.home, description: e.target.value },
                  })
                }
              />
              <Typography color="text.secondary">
                در صورت خالی بودن، متن پیش‌فرض سایت نمایش داده می‌شود.
              </Typography>
            </Stack>
          </GlassCard>
          <GlassCard>
            <Stack spacing={2}>
              <Typography component="h2" variant="h5">
                متن بخش‌های صفحه اصلی
              </Typography>
              <Typography color="text.secondary">
                برای استفاده از متن پیش‌فرض هر فیلد را خالی بگذارید.
              </Typography>
              {(
                Object.entries(homeCopyFields) as [
                  HomeCopyKey,
                  readonly [string, string],
                ][]
              ).map(([key, [label, fallback]]) => {
                const Field =
                  key === "storyDescription" ? RichTextField : TextField;
                return (
                  <Field
                    key={key}
                    label={label}
                    placeholder={fallback}
                    value={form.homeCopy[key] || ""}
                    {...field(`homeCopy.${key}`)}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        homeCopy: {
                          ...form.homeCopy,
                          [key]: event.target.value,
                        },
                      })
                    }
                    multiline={key === "storyDescription"}
                    slotProps={{ htmlInput: { maxLength: 1000 } }}
                  />
                );
              })}
            </Stack>
          </GlassCard>
          <Typography color="text.secondary">
            تغییرات ویدئو با دکمه‌های همان بخش جداگانه اعمال می‌شوند.
          </Typography>
          <HomeVideoManager />
        </SettingsSection>
        <SiteCopyManager
          value={form.siteCopy}
          onChange={(siteCopy) => setForm({ ...form, siteCopy })}
        />
        <SettingsSection title="درباره ما" {...sectionProps("about")}>
          <Stack spacing={2}>
            <TextField
              label="عنوان درباره ما"
              value={form.about.title}
              {...field("about.title")}
              onChange={(e) =>
                setForm({
                  ...form,
                  about: { ...form.about, title: e.target.value },
                })
              }
            />
            <RichTextField
              label="متن درباره ما"
              multiline
              minRows={5}
              value={form.about.description}
              {...field("about.description")}
              onChange={(e) =>
                setForm({
                  ...form,
                  about: { ...form.about, description: e.target.value },
                })
              }
            />
          </Stack>
        </SettingsSection>
        <SettingsSection title="تماس و ارتباطات" {...sectionProps("contact")}>
          <Stack spacing={2}>
            {(
              [
                ["title", "عنوان صفحه تماس"],
                ["description", "متن صفحه تماس"],
                ["phone", "تلفن"],
                ["email", "ایمیل"],
                ["address", "نشانی"],
                ["hours", "ساعات پاسخ‌گویی"],
                ["mapUrl", "لینک نقشه و مسیریابی"],
                ["messengerUrl", "لینک پیام‌رسان قبلی"],
              ] as const
            ).map(([key, label]) => {
              const Field = key === "description" ? RichTextField : TextField;
              return (
                <Field
                  key={key}
                  label={label}
                  multiline={
                    key === "description" ||
                    key === "address" ||
                    key === "hours"
                  }
                  minRows={
                    key === "description" ||
                    key === "address" ||
                    key === "hours"
                      ? 2
                      : undefined
                  }
                  value={form.contact[key]}
                  {...field(`contact.${key}`)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      contact: { ...form.contact, [key]: e.target.value },
                    })
                  }
                />
              );
            })}
            <Typography color="text.secondary">
              پیوندهای بیرونی باید HTTPS و بدون نام کاربری یا گذرواژه باشند.
            </Typography>
            <Typography variant="h6">پیام‌رسان‌ها</Typography>
            {form.contact.messengers.map((item, index) => (
              <Box key={index} className="settings-row">
                <TextField
                  label="نام پیام‌رسان"
                  value={item.label}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      contact: {
                        ...form.contact,
                        messengers: form.contact.messengers.map((m, i) =>
                          i === index ? { ...m, label: e.target.value } : m,
                        ),
                      },
                    })
                  }
                />
                <TextField
                  label="آدرس HTTPS"
                  value={item.url}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      contact: {
                        ...form.contact,
                        messengers: form.contact.messengers.map((m, i) =>
                          i === index ? { ...m, url: e.target.value } : m,
                        ),
                      },
                    })
                  }
                />
                <Button
                  type="button"
                  color="error"
                  onClick={() =>
                    setForm({
                      ...form,
                      contact: {
                        ...form.contact,
                        messengers: form.contact.messengers.filter(
                          (_, i) => i !== index,
                        ),
                      },
                    })
                  }
                >
                  حذف پیام‌رسان
                </Button>
              </Box>
            ))}
            <Button
              type="button"
              variant="outlined"
              disabled={form.contact.messengers.length >= 10}
              onClick={() =>
                setForm({
                  ...form,
                  contact: {
                    ...form.contact,
                    messengers: [
                      ...form.contact.messengers,
                      { label: "", url: "" },
                    ],
                  },
                })
              }
            >
              افزودن پیام‌رسان
            </Button>
          </Stack>
        </SettingsSection>
        <SettingsSection title="منو و پانوشت" {...sectionProps("navigation")}>
          <Stack spacing={2}>
            <RichTextField
              label="متن پانوشت"
              multiline
              minRows={2}
              value={form.footer.text}
              {...field("footer.text")}
              onChange={(e) =>
                setForm({ ...form, footer: { text: e.target.value } })
              }
            />
            {form.navigation.map((entry, index) => (
              <Box key={entry.path} className="settings-row">
                <Typography dir="ltr">{entry.path}</Typography>
                <TextField
                  label="عنوان پیوند"
                  value={entry.label}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      navigation: form.navigation.map((item, i) =>
                        i === index ? { ...item, label: e.target.value } : item,
                      ),
                    })
                  }
                />
                <TextField
                  label="ترتیب"
                  type="number"
                  value={entry.order}
                  slotProps={{ htmlInput: { min: 0, step: 1 } }}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      navigation: form.navigation.map((item, i) =>
                        i === index
                          ? {
                              ...item,
                              order:
                                e.target.value === ""
                                  ? -1
                                  : Number(e.target.value),
                            }
                          : item,
                      ),
                    })
                  }
                />
                <FormControlLabel
                  label="نمایش"
                  control={
                    <Checkbox
                      checked={entry.active}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          navigation: form.navigation.map((item, i) =>
                            i === index
                              ? { ...item, active: e.target.checked }
                              : item,
                          ),
                        })
                      }
                    />
                  }
                />
              </Box>
            ))}
          </Stack>
        </SettingsSection>
        <SettingsSection title="سوالات متداول" {...sectionProps("faqs")}>
          <Stack spacing={2}>
            {form.faqs.map((entry, index) => (
              <Accordion
                key={index}
                disableGutters
                expanded={openFaq === index}
                onChange={(_, expanded) => setOpenFaq(expanded ? index : null)}
              >
                <AccordionSummary
                  expandIcon={<span aria-hidden="true">⌄</span>}
                >
                  <Typography component="span">
                    {entry.question.trim() || `پرسش جدید ${index + 1}`}
                  </Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Stack spacing={2}>
                    <TextField
                      label="پرسش"
                      value={entry.question}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          faqs: form.faqs.map((item, i) =>
                            i === index
                              ? { ...item, question: e.target.value }
                              : item,
                          ),
                        })
                      }
                    />
                    <RichTextField
                      label="پاسخ"
                      multiline
                      minRows={3}
                      value={entry.answer}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          faqs: form.faqs.map((item, i) =>
                            i === index
                              ? { ...item, answer: e.target.value }
                              : item,
                          ),
                        })
                      }
                    />
                    <Box className="settings-row">
                      <TextField
                        label="ترتیب"
                        type="number"
                        value={entry.order}
                        slotProps={{ htmlInput: { min: 0, step: 1 } }}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            faqs: form.faqs.map((item, i) =>
                              i === index
                                ? {
                                    ...item,
                                    order:
                                      e.target.value === ""
                                        ? -1
                                        : Number(e.target.value),
                                  }
                                : item,
                            ),
                          })
                        }
                      />
                      <FormControlLabel
                        label="فعال"
                        control={
                          <Checkbox
                            checked={entry.active}
                            onChange={(e) =>
                              setForm({
                                ...form,
                                faqs: form.faqs.map((item, i) =>
                                  i === index
                                    ? { ...item, active: e.target.checked }
                                    : item,
                                ),
                              })
                            }
                          />
                        }
                      />
                      <Button
                        type="button"
                        color="error"
                        onClick={() => {
                          setForm({
                            ...form,
                            faqs: form.faqs.filter((_, i) => i !== index),
                          });
                          setOpenFaq(null);
                        }}
                      >
                        حذف پرسش
                      </Button>
                    </Box>
                  </Stack>
                </AccordionDetails>
              </Accordion>
            ))}
            <Button
              type="button"
              variant="outlined"
              disabled={form.faqs.length >= 30}
              onClick={() => {
                setOpenFaq(form.faqs.length);
                setForm({
                  ...form,
                  faqs: [
                    ...form.faqs,
                    {
                      question: "",
                      answer: "",
                      active: true,
                      order: form.faqs.length,
                    },
                  ],
                });
              }}
            >
              افزودن پرسش
            </Button>
          </Stack>
        </SettingsSection>
        <SettingsSection
          title="لوگوهای مشتریان و همکاران"
          {...sectionProps("logos")}
        >
          <Stack spacing={2}>
            <Typography color="text.secondary">
              تصویر عمومی و مجوز انتشار برای نمایش لوگو الزامی است.
            </Typography>
            {form.logos.map((entry, index) => (
              <Stack key={index} spacing={2} className="settings-item">
                <TextField
                  label="نام مشتری یا همکار"
                  value={entry.name}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      logos: form.logos.map((item, i) =>
                        i === index ? { ...item, name: e.target.value } : item,
                      ),
                    })
                  }
                />
                <MediaPicker
                  label="انتخاب تصویر لوگو"
                  value={entry.image}
                  onChange={(id) =>
                    setForm({
                      ...form,
                      logos: form.logos.map((item, i) =>
                        i === index ? { ...item, image: id } : item,
                      ),
                    })
                  }
                />
                <Box className="settings-row">
                  <TextField
                    label="ترتیب"
                    type="number"
                    value={entry.order}
                    slotProps={{ htmlInput: { min: 0, step: 1 } }}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        logos: form.logos.map((item, i) =>
                          i === index
                            ? {
                                ...item,
                                order:
                                  e.target.value === ""
                                    ? -1
                                    : Number(e.target.value),
                              }
                            : item,
                        ),
                      })
                    }
                  />
                  <FormControlLabel
                    label="مجوز انتشار تأیید شده"
                    control={
                      <Checkbox
                        checked={entry.permitted}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            logos: form.logos.map((item, i) =>
                              i === index
                                ? { ...item, permitted: e.target.checked }
                                : item,
                            ),
                          })
                        }
                      />
                    }
                  />
                  <FormControlLabel
                    label="نمایش"
                    control={
                      <Checkbox
                        checked={entry.active}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            logos: form.logos.map((item, i) =>
                              i === index
                                ? { ...item, active: e.target.checked }
                                : item,
                            ),
                          })
                        }
                      />
                    }
                  />
                  <Button
                    type="button"
                    color="error"
                    onClick={() =>
                      setForm({
                        ...form,
                        logos: form.logos.filter((_, i) => i !== index),
                      })
                    }
                  >
                    حذف لوگو
                  </Button>
                </Box>
              </Stack>
            ))}
            <Button
              type="button"
              variant="outlined"
              disabled={form.logos.length >= 30}
              onClick={() =>
                setForm({
                  ...form,
                  logos: [
                    ...form.logos,
                    {
                      name: "",
                      image: "",
                      permitted: false,
                      active: false,
                      order: form.logos.length,
                    },
                  ],
                })
              }
            >
              افزودن لوگو
            </Button>
          </Stack>
        </SettingsSection>
        <SettingsSection title="سئوی صفحات ثابت" {...sectionProps("seo")}>
          <Stack spacing={2}>
            <TextField
              select
              label="صفحه"
              value={seoPage}
              onChange={(e) => setSeoPage(e.target.value as StaticPage)}
            >
              {Object.entries(pageNames).map(([key, label]) => (
                <MenuItem key={key} value={key}>
                  {label}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="عنوان سئو"
              value={form.staticSeo[seoPage].title}
              onChange={(e) =>
                setForm({
                  ...form,
                  staticSeo: {
                    ...form.staticSeo,
                    [seoPage]: {
                      ...form.staticSeo[seoPage],
                      title: e.target.value,
                    },
                  },
                })
              }
            />
            <TextField
              label="توضیح سئو"
              multiline
              minRows={2}
              value={form.staticSeo[seoPage].description}
              onChange={(e) =>
                setForm({
                  ...form,
                  staticSeo: {
                    ...form.staticSeo,
                    [seoPage]: {
                      ...form.staticSeo[seoPage],
                      description: e.target.value,
                    },
                  },
                })
              }
            />
            <MediaPicker
              value={form.staticSeo[seoPage].shareImage}
              onChange={(id) =>
                setForm({
                  ...form,
                  staticSeo: {
                    ...form.staticSeo,
                    [seoPage]: { ...form.staticSeo[seoPage], shareImage: id },
                  },
                })
              }
            />
            <Typography color="text.secondary">
              فیلدهای خالی از عنوان صفحه ساخته می‌شوند.
            </Typography>
          </Stack>
        </SettingsSection>
        <Button type="submit" variant="contained" disabled={busy}>
          {busy ? "در حال ذخیره…" : "ذخیره تنظیمات"}
        </Button>
      </Stack>
    </Box>
  );
}
