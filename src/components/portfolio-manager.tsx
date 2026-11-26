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
const labels = {
  draft: "پیش‌نویس",
  published: "منتشرشده",
  inactive: "غیرفعال",
};
export function PortfolioManager() {
  const [items, setItems] = useState<Portfolio[]>([]);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<AdminListFilters>(emptyAdminFilters);
  const requestSequence = useRef(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [remove, setRemove] = useState<Portfolio | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const sequence = ++requestSequence.current;
    setLoading(true);
    try {
      const response = await fetch(
        `/api/admin/portfolio?${new URLSearchParams({ page: String(page), title: filters.title, status: filters.status })}`,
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
      setError(e instanceof Error ? e.message : "دریافت نمونه‌کارها ممکن نشد.");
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
      const response = await fetch(`/api/admin/portfolio/${remove.id}`, {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ updatedAt: remove.updatedAt }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setRemove(null);
      setNotice("نمونه‌کار حذف شد.");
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
          نمونه‌کارها
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          پروژه‌ها، تصاویر و روایت‌های تأییدشده را مدیریت کنید.
        </Typography>
      </Box>
      <Box>
        <Button
          variant="contained"
          component={Link}
          href="/admin/portfolio/new"
        >
          افزودن نمونه‌کار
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
                    component={Link}
                    href={`/admin/portfolio/${item.id}/edit`}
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
          صفحه {page} · {total} نمونه‌کار
        </Typography>
        <Button disabled={page * 12 >= total} onClick={() => setPage(page + 1)}>
          بعدی
        </Button>
      </Stack>
      <Dialog open={!!remove} onClose={() => !busy && setRemove(null)}>
        <DialogTitle>حذف نمونه‌کار</DialogTitle>
        <DialogContent>
          <Typography>آیا از حذف «{remove?.title}» مطمئن هستید؟</Typography>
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
