"use client";
import { useCallback, useEffect, useState } from "react";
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
import { GlassCard } from "./ui";
type Banner = {
  id?: string;
  updatedAt?: string;
  title: string;
  slug: string;
  body: string;
  link: string;
  image: string;
  status: "draft" | "published" | "inactive";
  order: number;
};
const blank = (): Banner => ({
  title: "",
  slug: "",
  body: "",
  link: "",
  image: "",
  status: "draft",
  order: 0,
});
const labels = {
  draft: "پیش‌نویس",
  published: "منتشرشده",
  inactive: "غیرفعال",
};
export function BannerManager() {
  const [items, setItems] = useState<Banner[]>([]),
    [page, setPage] = useState(1),
    [total, setTotal] = useState(0);
  const [form, setForm] = useState<Banner | null>(null),
    [remove, setRemove] = useState<Banner | null>(null);
  const [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [fields, setFields] = useState<Record<string, string>>({});
  const guard = useUnsavedChanges(form);
  function openForm(value: Banner) {
    guard.reset(value);
    setForm(value);
  }
  function closeForm() {
    if (!busy && guard.confirmDiscard()) {
      guard.reset(null);
      setForm(null);
    }
  }
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/admin/banners?page=${page}`, {
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setItems(data.items);
      setTotal(data.total);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "دریافت بنرها ممکن نشد.");
    } finally {
      setLoading(false);
    }
  }, [page]);
  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);
  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!form) return;
    setBusy(true);
    setError("");
    setFields({});
    const { id, updatedAt, ...data } = form;
    try {
      const response = await fetch(`/api/admin/banners${id ? `/${id}` : ""}`, {
        method: id ? "PUT" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...data, ...(updatedAt ? { updatedAt } : {}) }),
      });
      const result = await response.json();
      if (!response.ok) {
        setFields(result.fields || {});
        throw new Error(result.error);
      }
      guard.reset(null);
      setForm(null);
      setNotice("بنر ذخیره شد.");
      if (!id && page !== 1) setPage(1);
      else await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "ذخیره ممکن نشد.");
    } finally {
      setBusy(false);
    }
  }
  async function del() {
    if (!remove?.id) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/banners/${remove.id}`, {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ updatedAt: remove.updatedAt }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setRemove(null);
      setNotice("بنر حذف شد.");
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
        <Typography className="eyebrow">مدیریت صفحه اصلی</Typography>
        <Typography component="h1" variant="h4" sx={{ fontWeight: 700, mt: 1 }}>
          بنرها
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          بنرهای واقعی را با تصویر عمومی و ترتیب دلخواه منتشر کنید.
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
          افزودن بنر
        </Button>
      </Box>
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
                  <Box>
                    <Typography component="h2" variant="h6">
                      {item.title}
                    </Typography>
                    <Typography color="text.secondary">
                      {labels[item.status]} · ترتیب {item.order}
                    </Typography>
                    <Typography color="text.secondary">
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
                      openForm({ ...item });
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
          <Typography>هنوز بنری ثبت نشده است.</Typography>
        </GlassCard>
      )}
      <Stack direction="row" sx={{ gap: 2, alignItems: "center" }}>
        <Button disabled={page === 1} onClick={() => setPage(page - 1)}>
          قبلی
        </Button>
        <Typography>
          صفحه {page} · {total} بنر
        </Typography>
        <Button disabled={page * 12 >= total} onClick={() => setPage(page + 1)}>
          بعدی
        </Button>
      </Stack>
      <Dialog open={!!form} onClose={closeForm} fullWidth maxWidth="sm">
        <Box component="form" onSubmit={save}>
          <DialogTitle>{form?.id ? "ویرایش بنر" : "بنر جدید"}</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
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
                label="شناسه یکتا"
                value={form?.slug || ""}
                error={!!fields.slug}
                helperText={fields.slug || "حروف و اعداد با خط تیره"}
                onChange={(e) =>
                  form && setForm({ ...form, slug: e.target.value })
                }
              />
              <RichTextField
                label="متن بنر"
                multiline
                minRows={3}
                value={form?.body || ""}
                error={!!fields.body}
                helperText={fields.body}
                onChange={(e) =>
                  form && setForm({ ...form, body: e.target.value })
                }
              />
              <TextField
                label="پیوند بنر"
                value={form?.link || ""}
                error={!!fields.link}
                helperText={fields.link || "مسیر داخلی یا آدرس HTTPS؛ اختیاری"}
                onChange={(e) =>
                  form && setForm({ ...form, link: e.target.value })
                }
              />
              <TextField
                select
                label="وضعیت"
                value={form?.status || "draft"}
                onChange={(e) =>
                  form &&
                  setForm({
                    ...form,
                    status: e.target.value as Banner["status"],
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
                slotProps={{ htmlInput: { min: 0, max: 1000000, step: 1 } }}
                onChange={(e) =>
                  form &&
                  setForm({
                    ...form,
                    order: e.target.value === "" ? -1 : Number(e.target.value),
                  })
                }
              />
              <MediaPicker
                label="انتخاب تصویر بنر"
                value={form?.image || ""}
                onChange={(id) => form && setForm({ ...form, image: id })}
              />
              {fields.image && (
                <Typography color="error.light">{fields.image}</Typography>
              )}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button disabled={busy} onClick={closeForm}>
              انصراف
            </Button>
            <Button type="submit" variant="contained" disabled={busy}>
              ذخیره
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
      <Dialog open={!!remove} onClose={() => !busy && setRemove(null)}>
        <DialogTitle>حذف بنر</DialogTitle>
        <DialogContent>
          <Typography>آیا از حذف «{remove?.title}» مطمئن هستید؟</Typography>
          {error && <Alert severity="error">{error}</Alert>}
        </DialogContent>
        <DialogActions>
          <Button disabled={busy} onClick={() => setRemove(null)}>
            انصراف
          </Button>
          <Button disabled={busy} color="error" onClick={() => void del()}>
            حذف
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
