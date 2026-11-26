"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from "@mui/material";
import { AdminListFiltersForm, emptyAdminFilters } from "./admin-list-filters";
import type { AdminListFilters } from "@/lib/content/admin-list-filter";
import { GlassCard } from "./ui";
type Product = {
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
  seo: { title: string; description: string; shareImage: string };
};
const labels = {
  draft: "پیش‌نویس",
  published: "منتشرشده",
  inactive: "غیرفعال",
};
export function ProductManager() {
  const [items, setItems] = useState<Product[]>([]);
  const [categoryNames, setCategoryNames] = useState<Record<string, string>>(
    {},
  );
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<AdminListFilters>(emptyAdminFilters);
  const requestSequence = useRef(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [remove, setRemove] = useState<Product | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const sequence = ++requestSequence.current;
    setLoading(true);
    try {
      const response = await fetch(
        `/api/admin/products?${new URLSearchParams({ page: String(page), title: filters.title, status: filters.status })}`,
        {
          cache: "no-store",
        },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      if (sequence !== requestSequence.current) return;
      setItems(data.items);
      setCategoryNames(data.categoryNames || {});
      setTotal(data.total);
      setError("");
    } catch (e) {
      if (sequence !== requestSequence.current) return;
      setError(e instanceof Error ? e.message : "دریافت محصولات ممکن نشد.");
    } finally {
      if (sequence === requestSequence.current) setLoading(false);
    }
  }, [filters, page]);
  useEffect(() => {
    const sequenceRef = requestSequence;
    void Promise.resolve().then(load);
    return () => {
      sequenceRef.current++;
    };
  }, [load]);
  async function del() {
    if (!remove?.id) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/products/${remove.id}`, {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ updatedAt: remove.updatedAt }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setRemove(null);
      setNotice("محصول حذف شد.");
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
          محصولات
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          محصولات، تصاویر و اطلاعات نمایشگاهی را مدیریت کنید.
        </Typography>
      </Box>
      <Box>
        <Button variant="contained" component={Link} href="/admin/products/new">
          افزودن محصول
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
      {error && !remove && (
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
        <div className="product-admin-list">
          {items.map((item) => (
            <div className="product-admin-card glass-card" key={item.id}>
              <div className="product-admin-card-info">
                {item.featuredImage || item.images[0] ? (
                  <Box
                    component="img"
                    className="product-admin-thumbnail"
                    src={`/api/media/${item.featuredImage || item.images[0]}/thumb`}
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
                  <Typography component="h2" sx={{ fontWeight: 700 }}>
                    {item.title}
                  </Typography>
                  <Typography color="text.secondary" variant="body2">
                    دسته‌بندی:{" "}
                    {item.category
                      ? categoryNames[item.category] || "نامشخص"
                      : "بدون دسته‌بندی"}
                  </Typography>
                  <Typography color="text.secondary" variant="body2">
                    {labels[item.status]} · ترتیب {item.order}
                  </Typography>
                  <Typography color="text.secondary" variant="body2">
                    نشانی: <bdi>{item.slug}</bdi>
                  </Typography>
                </Box>
              </div>
              <Stack direction="row" sx={{ gap: 1 }}>
                <Button
                  variant="outlined"
                  component={Link}
                  href={`/admin/products/${item.id}/edit`}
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
            </div>
          ))}
        </div>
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
          صفحه {page} · {total} محصول
        </Typography>
        <Button disabled={page * 12 >= total} onClick={() => setPage(page + 1)}>
          بعدی
        </Button>
      </Stack>
      <Dialog open={!!remove} onClose={() => !busy && setRemove(null)}>
        <DialogTitle>حذف محصول</DialogTitle>
        <DialogContent>
          <Typography>
            آیا از حذف «{remove?.title}» مطمئن هستید؟ محصولات استفاده‌شده در
            پیام‌ها حذف نمی‌شوند.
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
