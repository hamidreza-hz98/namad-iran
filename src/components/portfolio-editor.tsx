"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControl,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useUnsavedChanges } from "./use-unsaved-changes";
import { MediaPicker } from "./media-picker";
import { RichTextField } from "./rich-text-editor";
type Portfolio = {
  id?: string;
  updatedAt?: string;
  title: string;
  slug: string;
  shortDescription: string;
  description: string;
  category: string;
  industries: string[];
  packagingTypes: string[];
  applications: string[];
  materials: string[];
  printTechniques: string[];
  images: string[];
  featuredImage: string;
  badges: string[];
  status: "draft" | "published" | "inactive";
  order: number;
  featured: boolean;
  catalogColor: string;
  catalogMaterial: "matte" | "metallic";
  problem: string;
  solution: string;
  result: string;
  services: string[];
  seo: { title: string; description: string; shareImage: string };
};
type Choice = { id: string; title: string; kind?: string };
type Choices = {
  categories: Choice[];
  industries: Choice[];
  taxonomy: Choice[];
  services: Choice[];
};
const initial = (): Portfolio => ({
  title: "",
  slug: "",
  shortDescription: "",
  description: "",
  category: "",
  industries: [],
  packagingTypes: [],
  applications: [],
  materials: [],
  printTechniques: [],
  images: [],
  featuredImage: "",
  badges: [],
  status: "draft",
  order: 0,
  featured: false,
  catalogColor: "#243e35",
  catalogMaterial: "matte",
  problem: "",
  solution: "",
  result: "",
  services: [],
  seo: { title: "", description: "", shareImage: "" },
});
const labels = {
  draft: "پیش‌نویس",
  published: "منتشرشده",
  inactive: "غیرفعال",
};
const attributes = [
  { field: "industries", label: "صنایع", kind: "" },
  { field: "packagingTypes", label: "نوع بسته‌بندی", kind: "packagingType" },
  { field: "applications", label: "کاربرد", kind: "application" },
  { field: "materials", label: "جنس", kind: "material" },
  { field: "printTechniques", label: "تکنیک چاپ", kind: "printTechnique" },
] as const;
export function PortfolioEditor({ portfolioId }: { portfolioId?: string }) {
  const router = useRouter();
  const [form, setForm] = useState<Portfolio | null>(null);
  const [choices, setChoices] = useState<Choices>({
    categories: [],
    industries: [],
    taxonomy: [],
    services: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [badges, setBadges] = useState("");
  const { reset: resetUnsaved } = useUnsavedChanges([form, badges]);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [choiceResponse, portfolioResponse] = await Promise.all([
          fetch("/api/admin/portfolio?choices=1", { cache: "no-store" }),
          portfolioId
            ? fetch(`/api/admin/portfolio/${portfolioId}`, {
                cache: "no-store",
              })
            : Promise.resolve(null),
        ]);
        const options = await choiceResponse.json();
        if (!choiceResponse.ok) throw new Error(options.error);
        const data = portfolioResponse
          ? await portfolioResponse.json()
          : initial();
        if (portfolioResponse && !portfolioResponse.ok)
          throw new Error(data.error);
        const { effectiveSeo: _unused, ...portfolio } = data;
        void _unused;
        if (active) {
          setChoices(options);
          resetUnsaved([portfolio, portfolio.badges.join("، ")]);
          setForm(portfolio);
          setBadges(portfolio.badges.join("، "));
        }
      } catch (e) {
        if (active)
          setError(e instanceof Error ? e.message : "دریافت اطلاعات ممکن نشد.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [portfolioId, resetUnsaved]);
  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!form) return;
    setBusy(true);
    setError("");
    setFields({});
    const { id, updatedAt, ...rest } = form;
    const payload = {
      ...rest,
      badges: badges
        .split(/[،,]/)
        .map((s) => s.trim())
        .filter(Boolean),
      ...(updatedAt ? { updatedAt } : {}),
    };
    try {
      const res = await fetch(`/api/admin/portfolio${id ? `/${id}` : ""}`, {
        method: id ? "PUT" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await res.json();
      if (!res.ok) {
        setFields(result.fields || {});
        throw new Error(result.error);
      }
      resetUnsaved([form, badges]);
      router.push("/admin/portfolio");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "ذخیره ممکن نشد.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setBusy(false);
    }
  }
  function move(index: number, direction: number) {
    if (!form) return;
    const next = index + direction;
    if (next < 0 || next >= form.images.length) return;
    const images = [...form.images];
    [images[index], images[next]] = [images[next], images[index]];
    setForm({ ...form, images });
  }
  if (loading) return <Typography role="status">در حال بارگذاری…</Typography>;
  if (!form)
    return (
      <Stack spacing={2}>
        <Alert severity="error">{error || "نمونه‌کار پیدا نشد."}</Alert>
        <Button component={Link} href="/admin/portfolio">
          بازگشت به نمونه‌کارها
        </Button>
      </Stack>
    );
  return (
    <Box component="form" onSubmit={save} className="product-editor">
      <div className="product-editor-heading">
        <div>
          <Typography className="eyebrow">مدیریت نمونه‌کارها</Typography>
          <Typography component="h1" variant="h4" sx={{ fontWeight: 700 }}>
            {portfolioId ? "ویرایش نمونه‌کار" : "نمونه‌کار جدید"}
          </Typography>
          <Typography color="text.secondary">
            اطلاعات نمونه‌کار را در بخش‌های زیر تکمیل کنید.
          </Typography>
        </div>
        <Button component={Link} href="/admin/portfolio">
          بازگشت به نمونه‌کارها
        </Button>
      </div>
      {error && (
        <Alert severity="error" role="alert">
          {error}
        </Alert>
      )}
      <div className="product-editor-sections">
        <section className="product-editor-section">
          <h2>اطلاعات اصلی</h2>
          <div className="product-editor-grid">
            <TextField
              required
              label="عنوان"
              value={form?.title || ""}
              error={!!fields.title}
              helperText={fields.title}
              onChange={(e) =>
                form && setForm({ ...form, title: e.target.value })
              }
            />
            <TextField
              required
              label="نشانی یکتا"
              value={form?.slug || ""}
              error={!!fields.slug}
              helperText={
                fields.slug ||
                "حروف و اعداد با خط تیره؛ نشانی قبلی پس از تغییر ۴۰۴ خواهد بود."
              }
              onChange={(e) =>
                form && setForm({ ...form, slug: e.target.value })
              }
            />
            <RichTextField
              label="توضیح کوتاه"
              multiline
              minRows={2}
              value={form?.shortDescription || ""}
              error={!!fields.shortDescription}
              helperText={fields.shortDescription}
              onChange={(e) =>
                form && setForm({ ...form, shortDescription: e.target.value })
              }
            />
            <RichTextField
              label="توضیح کامل"
              multiline
              minRows={4}
              value={form?.description || ""}
              error={!!fields.description}
              helperText={fields.description}
              onChange={(e) =>
                form && setForm({ ...form, description: e.target.value })
              }
            />
          </div>
        </section>
        <section className="product-editor-section">
          <h2>روایت پروژه</h2>
          <div className="product-editor-grid">
            {(
              [
                ["problem", "مسئله مشتری"],
                ["solution", "راهکار ارائه‌شده"],
                ["result", "نتیجه پروژه"],
              ] as const
            ).map(([field, label]) => (
              <TextField
                key={field}
                label={label}
                multiline
                minRows={2}
                value={form?.[field] || ""}
                error={!!fields[field]}
                helperText={
                  fields[field] || "اختیاری؛ فقط اطلاعات تأییدشده را وارد کنید."
                }
                onChange={(event) =>
                  form && setForm({ ...form, [field]: event.target.value })
                }
              />
            ))}
          </div>
        </section>
        <section className="product-editor-section">
          <h2>دسته‌بندی و ویژگی‌ها</h2>
          <div className="product-editor-grid">
            <FormControl fullWidth error={!!fields.services}>
              <InputLabel id="services-label">خدمات انجام‌شده</InputLabel>
              <Select
                labelId="services-label"
                label="خدمات انجام‌شده"
                multiple
                value={form?.services || []}
                onChange={(event) =>
                  form &&
                  setForm({
                    ...form,
                    services:
                      typeof event.target.value === "string"
                        ? event.target.value.split(",")
                        : event.target.value,
                  })
                }
                renderValue={(values) =>
                  values
                    .map(
                      (value) =>
                        choices.services.find((item) => item.id === value)
                          ?.title || "خدمت غیرفعال یا حذف‌شده",
                    )
                    .join("، ")
                }
              >
                {(form?.services || [])
                  .filter(
                    (id) => !choices.services.some((item) => item.id === id),
                  )
                  .map((id) => (
                    <MenuItem key={id} value={id}>
                      خدمت غیرفعال یا حذف‌شده (برای حذف انتخاب کنید)
                    </MenuItem>
                  ))}
                {choices.services.map((item) => (
                  <MenuItem key={item.id} value={item.id}>
                    <Checkbox checked={!!form?.services.includes(item.id)} />
                    {item.title}
                  </MenuItem>
                ))}
              </Select>
              {fields.services && (
                <Typography color="error.light">{fields.services}</Typography>
              )}
            </FormControl>
            <TextField
              select
              label="دسته‌بندی"
              value={form?.category || ""}
              error={!!fields.category}
              helperText={
                fields.category || "فقط دسته‌های منتشرشده قابل انتخاب‌اند."
              }
              onChange={(e) =>
                form && setForm({ ...form, category: e.target.value })
              }
            >
              <MenuItem value="">بدون دسته‌بندی</MenuItem>
              {form?.category &&
                !choices.categories.some((c) => c.id === form.category) && (
                  <MenuItem value={form.category}>
                    دسته قبلی غیرفعال یا حذف شده است
                  </MenuItem>
                )}
              {choices.categories.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {c.title}
                </MenuItem>
              ))}
            </TextField>
            {attributes.map(({ field, label, kind }) => {
              const options = kind
                ? choices.taxonomy.filter((c) => c.kind === kind)
                : choices.industries;
              const selected = form?.[field] || [];
              return (
                <FormControl key={field} fullWidth error={!!fields[field]}>
                  <InputLabel id={`${field}-label`}>{label}</InputLabel>
                  <Select
                    labelId={`${field}-label`}
                    label={label}
                    multiple
                    value={selected}
                    onChange={(e) =>
                      form &&
                      setForm({
                        ...form,
                        [field]:
                          typeof e.target.value === "string"
                            ? e.target.value.split(",")
                            : e.target.value,
                      })
                    }
                    renderValue={(values) =>
                      values
                        .map(
                          (v) =>
                            options.find((o) => o.id === v)?.title ||
                            "مورد غیرفعال یا حذف‌شده",
                        )
                        .join("، ")
                    }
                  >
                    {selected
                      .filter((v) => !options.some((o) => o.id === v))
                      .map((v) => (
                        <MenuItem key={v} value={v}>
                          مورد غیرفعال یا حذف‌شده (برای حذف انتخاب کنید)
                        </MenuItem>
                      ))}
                    {options.map((option) => (
                      <MenuItem key={option.id} value={option.id}>
                        <Checkbox checked={selected.includes(option.id)} />
                        {option.title}
                      </MenuItem>
                    ))}
                  </Select>
                  {fields[field] && (
                    <Typography color="error.light" variant="body2">
                      {fields[field]}
                    </Typography>
                  )}
                </FormControl>
              );
            })}
            <TextField
              label="برچسب‌ها"
              value={badges}
              helperText={
                fields.badges ||
                "برچسب‌ها را با ویرگول جدا کنید؛ حداکثر ۱۰ مورد."
              }
              error={!!fields.badges}
              onChange={(e) => setBadges(e.target.value)}
            />
          </div>
        </section>
        <section className="product-editor-section">
          <h2>انتشار و نمایش</h2>
          <div className="product-editor-grid">
            <TextField
              select
              label="وضعیت"
              value={form?.status || "draft"}
              onChange={(e) =>
                form &&
                setForm({
                  ...form,
                  status: e.target.value as Portfolio["status"],
                })
              }
            >
              {Object.entries(labels).map(([key, label]) => (
                <MenuItem key={key} value={key}>
                  {label}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="ترتیب نمایش"
              type="number"
              value={form?.order ?? 0}
              error={!!fields.order}
              helperText={fields.order}
              onChange={(e) =>
                form &&
                setForm({
                  ...form,
                  order: e.target.value === "" ? -1 : Number(e.target.value),
                })
              }
              slotProps={{ htmlInput: { min: 0, max: 1000000, step: 1 } }}
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={!!form?.featured}
                  onChange={(e) =>
                    form && setForm({ ...form, featured: e.target.checked })
                  }
                />
              }
              label="نمونه‌کار منتخب"
            />
          </div>
        </section>
        <section className="product-editor-section">
          <h2>گالری تصاویر</h2>
          <Typography color="text.secondary">
            تا ۱۲ تصویر عمومی؛ ترتیب نمایش را با دکمه‌ها تنظیم کنید.
          </Typography>
          <MediaPicker
            label="افزودن تصویر به گالری"
            value=""
            onChange={(id) => {
              if (
                form &&
                id &&
                !form.images.includes(id) &&
                form.images.length < 12
              )
                setForm({
                  ...form,
                  images: [...form.images, id],
                  featuredImage: form.featuredImage || id,
                });
            }}
          />
          {fields.images && (
            <Typography color="error.light">{fields.images}</Typography>
          )}
          <div className="product-admin-gallery">
            {form?.images.map((id, index) => (
              <Box key={id} className="product-admin-image">
                <Box component="img" src={`/api/media/${id}/thumb`} alt="" />
                <Typography variant="body2">
                  {form.featuredImage === id
                    ? "تصویر شاخص"
                    : `تصویر ${index + 1}`}
                </Typography>
                <Stack direction="row" sx={{ flexWrap: "wrap" }}>
                  <Button
                    onClick={() => setForm({ ...form, featuredImage: id })}
                    disabled={form.featuredImage === id}
                  >
                    شاخص
                  </Button>
                  <Button
                    aria-label={`انتقال تصویر ${index + 1} به قبل`}
                    disabled={index === 0}
                    onClick={() => move(index, -1)}
                  >
                    قبل
                  </Button>
                  <Button
                    aria-label={`انتقال تصویر ${index + 1} به بعد`}
                    disabled={index === form.images.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    بعد
                  </Button>
                  <Button
                    color="error"
                    onClick={() =>
                      setForm({
                        ...form,
                        images: form.images.filter((v) => v !== id),
                        featuredImage:
                          form.featuredImage === id ? "" : form.featuredImage,
                      })
                    }
                  >
                    حذف
                  </Button>
                </Stack>
              </Box>
            ))}
          </div>
          {fields.featuredImage && (
            <Typography color="error.light">{fields.featuredImage}</Typography>
          )}
        </section>
        <section className="product-editor-section">
          <h2>ظاهر کاتالوگ دیجیتال</h2>
          <div className="product-editor-grid">
            <TextField
              label="رنگ پس‌زمینه کاتالوگ"
              value={form?.catalogColor || "#243e35"}
              error={!!fields.catalogColor}
              helperText={fields.catalogColor || "رنگ شش‌رقمی مانند #243e35"}
              onChange={(event) =>
                form && setForm({ ...form, catalogColor: event.target.value })
              }
              slotProps={{ htmlInput: { dir: "ltr", maxLength: 7 } }}
            />
            <TextField
              select
              label="جنس جلوه کاتالوگ"
              value={form?.catalogMaterial || "matte"}
              onChange={(event) =>
                form &&
                setForm({
                  ...form,
                  catalogMaterial: event.target.value as "matte" | "metallic",
                })
              }
            >
              <MenuItem value="matte">مات</MenuItem>
              <MenuItem value="metallic">متالایز</MenuItem>
            </TextField>
          </div>
        </section>
        <section className="product-editor-section">
          <h2>تنظیمات سئو</h2>
          <Typography color="text.secondary">
            فیلد خالی از عنوان نمونه‌کار ساخته می‌شود.
          </Typography>
          <TextField
            label="عنوان سئو"
            value={form?.seo.title || ""}
            error={!!fields["seo.title"]}
            helperText={
              fields["seo.title"] || `${form?.title || "عنوان"} | نماد ایران`
            }
            onChange={(e) =>
              form &&
              setForm({
                ...form,
                seo: { ...form.seo, title: e.target.value },
              })
            }
          />
          <TextField
            label="توضیح سئو"
            multiline
            minRows={2}
            value={form?.seo.description || ""}
            error={!!fields["seo.description"]}
            helperText={
              fields["seo.description"] ||
              `آشنایی با ${form?.title || "عنوان"} در نماد ایران.`
            }
            onChange={(e) =>
              form &&
              setForm({
                ...form,
                seo: { ...form.seo, description: e.target.value },
              })
            }
          />
          <MediaPicker
            value={form?.seo.shareImage || ""}
            onChange={(id) =>
              form && setForm({ ...form, seo: { ...form.seo, shareImage: id } })
            }
          />
        </section>
      </div>
      <div className="product-editor-actions">
        <Button component={Link} href="/admin/portfolio" disabled={busy}>
          انصراف
        </Button>
        <Button disabled={busy} type="submit" variant="contained">
          {busy ? "در حال ذخیره…" : "ذخیره نمونه‌کار"}
        </Button>
      </div>
    </Box>
  );
}
