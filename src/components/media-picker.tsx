"use client";
import { useEffect, useState } from "react";
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
type Media = { id: string; filename: string; alt: string; isPublic: boolean };
export function MediaPicker({
  value,
  onChange,
  label = "انتخاب تصویر سئو",
}: {
  value: string;
  onChange: (value: string) => void;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Media[]>([]);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState("");
  const [failedPreview, setFailedPreview] = useState("");
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ q: query, page: String(page) });
    fetch(`/api/admin/media?${params}`, { signal: controller.signal })
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error);
        setItems(data.items);
        setTotal(data.total);
        setError("");
      })
      .catch((e) => {
        if (e.name !== "AbortError") setError("دریافت رسانه‌ها ممکن نشد.");
      });
    return () => controller.abort();
  }, [open, query, page]);
  return (
    <>
      <Stack
        direction="row"
        sx={{ flexWrap: "wrap", gap: 1, alignItems: "center" }}
      >
        <Button variant="outlined" onClick={() => setOpen(true)}>
          {label}
        </Button>
        {value && (
          <>
            <div className="media-picker-preview">
              {failedPreview === value ? (
                <Typography
                  variant="body2"
                  color="text.secondary"
                  role="status"
                >
                  پیش‌نمایش تصویر در دسترس نیست.
                </Typography>
              ) : (
                <Box
                  component="img"
                  src={`/api/media/${encodeURIComponent(value)}/thumb`}
                  alt={`تصویر انتخاب‌شده برای ${label}`}
                  onError={() => setFailedPreview(value)}
                />
              )}
              <Typography variant="body2" color="text.secondary">
                تصویر انتخاب‌شده
              </Typography>
            </div>
            <Button
              onClick={() => {
                setFailedPreview("");
                onChange("");
              }}
            >
              حذف انتخاب
            </Button>
          </>
        )}
      </Stack>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        fullWidth
        maxWidth="md"
      >
        <DialogTitle>انتخاب تصویر عمومی</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">
            فقط تصاویر عمومی قابل انتخاب‌اند؛ وضعیت را در کتابخانه رسانه تغییر
            دهید.
          </Typography>
          <Box
            component="form"
            onSubmit={(event) => {
              event.preventDefault();
              setPage(1);
              setQuery(search);
            }}
            sx={{ display: "flex", gap: 1, my: 2 }}
          >
            <TextField
              label="نام فایل"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              slotProps={{ htmlInput: { maxLength: 100 } }}
            />
            <Button type="submit">جست‌وجو</Button>
          </Box>
          {error && <Typography role="alert">{error}</Typography>}
          <div className="picker-grid">
            {items.map((item) => (
              <button
                type="button"
                key={item.id}
                disabled={!item.isPublic}
                className="picker-item"
                aria-pressed={value === item.id}
                onClick={() => {
                  setFailedPreview("");
                  onChange(item.id);
                  setOpen(false);
                }}
              >
                <Box
                  component="img"
                  src={`/api/media/${item.id}/thumb`}
                  alt={item.alt}
                  loading="lazy"
                />
                <span>{item.filename}</span>
                <small>
                  {value === item.id
                    ? "انتخاب‌شده"
                    : item.isPublic
                      ? "انتخاب"
                      : "خصوصی"}
                </small>
              </button>
            ))}
          </div>
          {!items.length && <Typography>تصویری یافت نشد.</Typography>}
          <Stack direction="row" sx={{ gap: 2, mt: 2 }}>
            <Button disabled={page <= 1} onClick={() => setPage(page - 1)}>
              قبلی
            </Button>
            <Typography>صفحه {page}</Typography>
            <Button
              disabled={page * 18 >= total}
              onClick={() => setPage(page + 1)}
            >
              بعدی
            </Button>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>بستن</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
