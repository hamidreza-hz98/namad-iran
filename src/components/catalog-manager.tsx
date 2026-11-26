"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useUnsavedChanges } from "./use-unsaved-changes";
import { MediaPicker } from "./media-picker";
import { RichTextField } from "./rich-text-editor";
import { AdminListFiltersForm, emptyAdminFilters } from "./admin-list-filters";
import type { AdminListFilters } from "@/lib/content/admin-list-filter";
import { GlassCard } from "./ui";
type Entry = {
  id: string;
  title: string;
  slug: string;
  description: string;
  status: "draft" | "published" | "inactive";
  order: number;
  image: string;
  motionVariant: "box" | "cylinder" | "pouch";
  updatedAt: string;
  seo: { title: string; description: string; shareImage: string };
};
type Form = Omit<Entry, "id" | "updatedAt"> & {
  id?: string;
  updatedAt?: string;
};
const blank = (): Form => ({
  title: "",
  slug: "",
  description: "",
  status: "draft",
  order: 0,
  image: "",
  motionVariant: "box",
  seo: { title: "", description: "", shareImage: "" },
});
const statusLabels = {
  draft: "پیش‌نویس",
  published: "منتشرشده",
  inactive: "غیرفعال",
};
export function CatalogManager({
  type,
}: {
  type: "categories" | "industries";
}) {
  const label = type === "categories" ? "دسته‌بندی" : "صنعت";
  const [items, setItems] = useState<Entry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<AdminListFilters>(emptyAdminFilters);
  const requestSequence = useRef(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState<Form | null>(null);
  const guard = useUnsavedChanges(form);
  function openForm(value: Form) {
    guard.reset(value);
    setForm(value);
  }
  function closeForm() {
    if (!busy && guard.confirmDiscard()) {
      guard.reset(null);
      setForm(null);
    }
  }
  const [remove, setRemove] = useState<Entry | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const sequence = ++requestSequence.current;
    setLoading(true);
    try {
      const response = await fetch(
        `/api/admin/catalog/${type}?${new URLSearchParams({ page: String(page), title: filters.title, status: filters.status })}`,
        {
          cache: "no-store",
        },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      if (sequence !== requestSequence.current) return;
      setItems(data.items);
      setTotal(data.total);
      setError("");
    } catch (e) {
      if (sequence !== requestSequence.current) return;
      setError(e instanceof Error ? e.message : "دریافت اطلاعات ممکن نشد.");
    } finally {
      if (sequence === requestSequence.current) setLoading(false);
    }
  }, [filters, page, type]);
  useEffect(() => {
    const sequenceRef = requestSequence;
    void Promise.resolve().then(load);
    return () => {
      sequenceRef.current++;
    };
  }, [load]);
  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!form) return;
    setBusy(true);
    setError("");
    setFields({});
    const { id, ...payload } = form;
    try {
      const response = await fetch(
        `/api/admin/catalog/${type}${id ? `/${id}` : ""}`,
        {
          method: id ? "PUT" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const result = await response.json();
      if (!response.ok) {
        setFields(result.fields || {});
        throw new Error(result.error);
      }
      guard.reset(null);
      setForm(null);
      setNotice("تغییرات ذخیره شد.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "ذخیره ممکن نشد.");
    } finally {
      setBusy(false);
    }
  }
  async function del() {
    if (!remove) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/catalog/${type}/${remove.id}`, {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ updatedAt: remove.updatedAt }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setRemove(null);
      setNotice("مورد حذف شد.");
      if (page > 1 && items.length === 1) setPage(page - 1);
      else await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "حذف ممکن نشد.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Stack spacing={3}>
      <Box>
        <Typography className="eyebrow">مدیریت محتوا</Typography>
        <Typography component="h1" variant="h4" sx={{ fontWeight: 700, mt: 1 }}>
          {type === "categories" ? "مدیریت دسته‌بندی‌ها" : "مدیریت صنایع"}
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          عنوان، محتوا، نمایش و سئو را مدیریت کنید.
        </Typography>
      </Box>
      <Box>
        <Button
          variant="contained"
          onClick={() => {
            setError("");
            setFields({});
            openForm(blank());
          }}
        >
          افزودن {label}
        </Button>
      </Box>
      <AdminListFiltersForm
        onApply={(next) => {
          setPage(1);
          setFilters(next);
        }}
      />
      {notice && (
        <Alert severity="success" onClose={() => setNotice("")}>
          {notice}
        </Alert>
      )}
      {error && !form && !remove && (
        <Alert
          severity="error"
          action={<Button onClick={() => void load()}>تلاش دوباره</Button>}
        >
          {error}
        </Alert>
      )}
      {loading ? (
        <Typography role="status">در حال بارگذاری…</Typography>
      ) : items.length ? (
        <Stack className="admin-compact-list" spacing={2}>
          {items.map((item) => (
            <GlassCard key={item.id}>
              <Stack
                direction={{ xs: "column", sm: "row" }}
                sx={{
                  gap: 2,
                  justifyContent: "space-between",
                  alignItems: { sm: "center" },
                }}
              >
                <Box className="product-admin-card-info">
                  {item.image ? (
                    <Box
                      component="img"
                      className="product-admin-thumbnail"
                      src={`/api/media/${item.image}/thumb`}
                      alt=""
                    />
                  ) : (
                    <div
                      className="product-admin-thumbnail product-admin-placeholder"
                      aria-hidden="true"
                    >
                      بدون تصویر
                    </div>
                  )}
                  <Box sx={{ minWidth: 0 }}>
                    <Typography component="h2" variant="h6">
                      {item.title}
                    </Typography>
                    <Typography color="text.secondary">
                      {statusLabels[item.status]} · ترتیب {item.order}
                    </Typography>
                    <Typography
                      color="text.secondary"
                      sx={{ overflowWrap: "anywhere" }}
                    >
                      نشانی: <bdi>{item.slug}</bdi>
                    </Typography>
                  </Box>
                </Box>
                <Stack direction="row" sx={{ gap: 1 }}>
                  <Button
                    variant="outlined"
                    onClick={() => {
                      setError("");
                      setFields({});
                      openForm({
                        id: item.id,
                        updatedAt: item.updatedAt,
                        title: item.title,
                        slug: item.slug,
                        description: item.description,
                        status: item.status,
                        order: item.order,
                        image: item.image,
                        motionVariant: item.motionVariant,
                        seo: item.seo,
                      });
                    }}
                  >
                    ویرایش
                  </Button>
                  <Button
                    color="error"
                    onClick={() => {
                      setError("");
                      setRemove(item);
                    }}
                  >
                    حذف
                  </Button>
                </Stack>
              </Stack>
            </GlassCard>
          ))}
        </Stack>
      ) : (
        <GlassCard>
          <Typography>
            {filters.title || filters.status
              ? "موردی با این فیلترها پیدا نشد."
              : "هنوز موردی ثبت نشده است."}
          </Typography>
        </GlassCard>
      )}
      <Stack direction="row" sx={{ gap: 2, alignItems: "center" }}>
        <Button disabled={page === 1} onClick={() => setPage(page - 1)}>
          قبلی
        </Button>
        <Typography>
          صفحه {page} · {total} مورد
        </Typography>
        <Button disabled={page * 12 >= total} onClick={() => setPage(page + 1)}>
          بعدی
        </Button>
      </Stack>
      <Dialog open={!!form} onClose={closeForm} fullWidth maxWidth="sm">
        <Box component="form" onSubmit={save}>
          <DialogTitle>
            {form?.id ? `ویرایش ${label}` : `${label} جدید`}
          </DialogTitle>
          <DialogContent>
            <Stack spacing={2.5} sx={{ pt: 1 }}>
              {error && <Alert severity="error">{error}</Alert>}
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
                  "حروف و اعداد با خط تیره؛ نشانی قبلی پس از تغییر، ۴۰۴ خواهد بود."
                }
                onChange={(e) =>
                  form && setForm({ ...form, slug: e.target.value })
                }
              />
              <RichTextField
                label="توضیح"
                multiline
                minRows={3}
                value={form?.description || ""}
                error={!!fields.description}
                helperText={fields.description}
                onChange={(e) =>
                  form && setForm({ ...form, description: e.target.value })
                }
              />
              <TextField
                select
                label="وضعیت"
                value={form?.status || "draft"}
                onChange={(e) =>
                  form &&
                  setForm({ ...form, status: e.target.value as Form["status"] })
                }
              >
                {Object.entries(statusLabels).map(([key, name]) => (
                  <MenuItem key={key} value={key}>
                    {name}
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
              {type === "categories" && (
                <TextField
                  select
                  label="فرم نمایشی دسته‌بندی"
                  value={form?.motionVariant || "box"}
                  onChange={(event) =>
                    form &&
                    setForm({
                      ...form,
                      motionVariant: event.target
                        .value as Form["motionVariant"],
                    })
                  }
                  helperText="جلوه بصری متناسب با فرم بسته‌بندی را انتخاب کنید."
                >
                  <MenuItem value="box">جعبه</MenuItem>
                  <MenuItem value="cylinder">استوانه</MenuItem>
                  <MenuItem value="pouch">پاکت</MenuItem>
                </TextField>
              )}
              <MediaPicker
                label="انتخاب تصویر شاخص"
                value={form?.image || ""}
                onChange={(value) => form && setForm({ ...form, image: value })}
              />
              {fields.image && (
                <Typography color="error.light">{fields.image}</Typography>
              )}
              <Typography variant="h6">تنظیمات سئو</Typography>
              <Typography color="text.secondary">
                فیلد خالی از عنوان ساخته می‌شود؛ متن سفارشی حفظ می‌شود.
              </Typography>
              <TextField
                label="عنوان سئو"
                value={form?.seo.title || ""}
                error={!!fields["seo.title"]}
                helperText={
                  fields["seo.title"] ||
                  `${form?.title || "عنوان"} | نماد ایران`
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
                onChange={(value) =>
                  form &&
                  setForm({ ...form, seo: { ...form.seo, shareImage: value } })
                }
              />
              {fields["seo.shareImage"] && (
                <Typography color="error.light">
                  {fields["seo.shareImage"]}
                </Typography>
              )}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button disabled={busy} onClick={closeForm}>
              انصراف
            </Button>
            <Button disabled={busy} type="submit" variant="contained">
              ذخیره
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
      <Dialog open={!!remove} onClose={() => !busy && setRemove(null)}>
        <DialogTitle>حذف {label}</DialogTitle>
        <DialogContent>
          <Typography>
            آیا از حذف «{remove?.title}» مطمئن هستید؟ موارد استفاده‌شده در محتوا
            حذف نمی‌شوند.
          </Typography>
          {error && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {error}
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button disabled={busy} onClick={() => setRemove(null)}>
            انصراف
          </Button>
          <Button disabled={busy} color="error" onClick={del}>
            حذف
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
