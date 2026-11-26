"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { GlassCard } from "./ui";
type Item = {
  id: string;
  filename: string;
  alt: string;
  isPublic: boolean;
  originalType: string;
  createdAt: string;
  variants: { large: { width: number; height: number } };
};
type Result = { items: Item[]; total: number; page: number; limit: number };
export function MediaLibrary() {
  const [data, setData] = useState<Result>({
    items: [],
    total: 0,
    page: 1,
    limit: 18,
  });
  const [filters, setFilters] = useState({ q: "", type: "", from: "", to: "" });
  const [query, setQuery] = useState(filters);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [edit, setEdit] = useState<Item | null>(null);
  const [remove, setRemove] = useState<Item | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [alt, setAlt] = useState("");
  const latestRequest = useRef(0);
  const refresh = useCallback(async () => {
    const current = ++latestRequest.current;
    try {
      const params = new URLSearchParams({ ...query, page: String(page) });
      const res = await fetch(`/api/admin/media?${params}`, {
        cache: "no-store",
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      if (current === latestRequest.current) setData(result);
    } catch (error) {
      if (current === latestRequest.current)
        setMessage(
          error instanceof Error ? error.message : "دریافت رسانه‌ها ممکن نشد.",
        );
    } finally {
      if (current === latestRequest.current) setLoading(false);
    }
  }, [page, query]);
  useEffect(() => {
    void Promise.resolve().then(refresh);
  }, [refresh]);
  async function upload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    if (!file) return;
    setBusy(true);
    setMessage("");
    try {
      const form = new FormData();
      form.set("file", file);
      form.set("alt", alt);
      const res = await fetch("/api/admin/media", {
        method: "POST",
        body: form,
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      setMessage("تصویر ذخیره شد و به‌صورت خصوصی در دسترس است.");
      setFile(null);
      setAlt("");
      formElement.reset();
      setLoading(true);
      if (page !== 1) setPage(1);
      else await refresh();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "بارگذاری انجام نشد.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function change(method: "PATCH" | "DELETE") {
    const item = method === "PATCH" ? edit : remove;
    if (!item) return;
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch(`/api/admin/media/${item.id}`, {
        method,
        ...(method === "PATCH"
          ? {
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ alt: item.alt, isPublic: item.isPublic }),
            }
          : {}),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      setEdit(null);
      setRemove(null);
      setMessage(method === "PATCH" ? "تغییرات ذخیره شد." : "تصویر حذف شد.");
      await refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "عملیات انجام نشد.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Stack spacing={4}>
      <Box>
        <Typography className="eyebrow">کتابخانه رسانه</Typography>
        <Typography component="h1" variant="h4" sx={{ fontWeight: 700, mt: 1 }}>
          تصاویر سایت
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          تصاویر JPEG، PNG و WebP تا ۸ مگابایت به WebP تبدیل و ابتدا خصوصی ذخیره
          می‌شوند.
        </Typography>
      </Box>
      <GlassCard>
        <Box component="form" onSubmit={upload}>
          <Stack spacing={2}>
            <Typography component="h2" variant="h6">
              افزودن تصویر
            </Typography>
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 2,
                flexWrap: "wrap",
              }}
            >
              <Button component="label" variant="outlined">
                انتخاب تصویر
                <input
                  className="visually-hidden-file"
                  type="file"
                  aria-label="انتخاب تصویر"
                  accept="image/jpeg,image/png,image/webp"
                  required
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </Button>
              <Typography
                component="span"
                color="text.secondary"
                sx={{ overflowWrap: "anywhere" }}
              >
                {file?.name || "تصویری انتخاب نشده است."}
              </Typography>
            </Box>
            <TextField
              label="متن جایگزین"
              value={alt}
              onChange={(e) => setAlt(e.target.value)}
              slotProps={{ htmlInput: { maxLength: 300 } }}
              helperText="توضیحی کوتاه و کاربردی برای تصویر بنویسید."
            />
            <Box>
              <Button
                type="submit"
                variant="contained"
                disabled={busy || !file}
              >
                بارگذاری تصویر
              </Button>
            </Box>
          </Stack>
        </Box>
      </GlassCard>
      <Box
        component="form"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          setQuery(filters);
        }}
      >
        <div className="media-filters">
          <TextField
            label="جست‌وجوی نام فایل"
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
          />
          <TextField
            select
            label="نوع فایل اولیه"
            value={filters.type}
            onChange={(e) => setFilters({ ...filters, type: e.target.value })}
          >
            <MenuItem value="">همه</MenuItem>
            <MenuItem value="image/jpeg">JPEG</MenuItem>
            <MenuItem value="image/png">PNG</MenuItem>
            <MenuItem value="image/webp">WebP</MenuItem>
          </TextField>
          <TextField
            type="date"
            label="از تاریخ"
            value={filters.from}
            onChange={(e) => setFilters({ ...filters, from: e.target.value })}
            slotProps={{
              inputLabel: { shrink: true },
              htmlInput: { dir: "ltr" },
            }}
          />
          <TextField
            type="date"
            label="تا تاریخ"
            value={filters.to}
            onChange={(e) => setFilters({ ...filters, to: e.target.value })}
            slotProps={{
              inputLabel: { shrink: true },
              htmlInput: { dir: "ltr" },
            }}
          />
          <Button type="submit" variant="outlined">
            اعمال فیلتر
          </Button>
        </div>
      </Box>
      {message && <Typography role="status">{message}</Typography>}
      {loading ? (
        <Typography role="status">در حال بارگذاری…</Typography>
      ) : data.items.length ? (
        <>
          <div className="media-grid">
            {data.items.map((item) => (
              <GlassCard key={item.id}>
                <Box
                  component="img"
                  src={`/api/media/${item.id}/thumb`}
                  alt={item.alt || ""}
                  className="media-image"
                />
                <Typography sx={{ overflowWrap: "anywhere", mt: 1 }}>
                  {item.filename}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {item.isPublic ? "عمومی" : "خصوصی"} ·{" "}
                  {item.variants.large.width} × {item.variants.large.height}
                </Typography>
                <Stack direction="row" sx={{ gap: 1, mt: 2, flexWrap: "wrap" }}>
                  <Button
                    variant="outlined"
                    onClick={() => {
                      setMessage("");
                      setEdit(item);
                    }}
                  >
                    ویرایش
                  </Button>
                  <Button
                    color="error"
                    onClick={() => {
                      setMessage("");
                      setRemove(item);
                    }}
                  >
                    حذف
                  </Button>
                </Stack>
              </GlassCard>
            ))}
          </div>
          <Stack direction="row" sx={{ gap: 2, alignItems: "center" }}>
            <Button disabled={page <= 1} onClick={() => setPage(page - 1)}>
              صفحه قبل
            </Button>
            <Typography>
              صفحه {page} · {data.total} تصویر
            </Typography>
            <Button
              disabled={page * data.limit >= data.total}
              onClick={() => setPage(page + 1)}
            >
              صفحه بعد
            </Button>
          </Stack>
        </>
      ) : (
        <Typography>تصویری با این مشخصات یافت نشد.</Typography>
      )}
      <Dialog
        open={!!edit}
        onClose={() => !busy && setEdit(null)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>ویرایش تصویر</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              label="متن جایگزین"
              value={edit?.alt || ""}
              onChange={(e) =>
                edit && setEdit({ ...edit, alt: e.target.value })
              }
              slotProps={{ htmlInput: { maxLength: 300 } }}
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={!!edit?.isPublic}
                  onChange={(e) =>
                    edit && setEdit({ ...edit, isPublic: e.target.checked })
                  }
                />
              }
              label="امکان نمایش عمومی تصویر"
            />
            <Typography color="text.secondary">
              تصویر عمومی از طریق لینک مستقیم قابل مشاهده است.
            </Typography>
            {message && (
              <Typography role="alert" color="error.light">
                {message}
              </Typography>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEdit(null)} disabled={busy}>
            انصراف
          </Button>
          <Button
            onClick={() => change("PATCH")}
            variant="contained"
            disabled={busy}
          >
            ذخیره
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog open={!!remove} onClose={() => !busy && setRemove(null)}>
        <DialogTitle>حذف تصویر</DialogTitle>
        <DialogContent>
          آیا از حذف «{remove?.filename}» مطمئن هستید؟ تصاویر استفاده‌شده در
          محتوا حذف نمی‌شوند.
          {message && (
            <Typography role="alert" color="error.light">
              {message}
            </Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRemove(null)} disabled={busy}>
            انصراف
          </Button>
          <Button
            onClick={() => change("DELETE")}
            color="error"
            disabled={busy}
          >
            حذف تصویر
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
