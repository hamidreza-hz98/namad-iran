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
import { GlassCard } from "./ui";
type Status = "new" | "in_progress" | "answered";
type Row = {
  id: string;
  type: "contact" | "consultation" | "inquiry";
  name: string;
  contact: string;
  status: Status;
  createdAt: string;
};
type Detail = Row & {
  body: string;
  productType: string;
  industryName: string;
  productTitle: string;
  serviceTitle: string;
  sourcePath: string;
  updatedAt: string;
  sms: {
    state: "disabled" | "pending" | "sending" | "sent" | "failed" | "unknown";
    reason: string;
    attempts: number;
    provider: string;
  };
  attachments: {
    id: string;
    name: string;
    contentType: string;
    size: number;
  }[];
};
const states: Record<Status, string> = {
  new: "جدید",
  in_progress: "در حال پیگیری",
  answered: "پاسخ داده‌شده",
};
const types: Record<Row["type"], string> = {
  contact: "تماس عمومی",
  consultation: "مشاوره تخصصی",
  inquiry: "استعلام",
};
function date(value: string) {
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? "—"
    : new Intl.DateTimeFormat("fa-IR", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(d);
}
export function MessagesManager() {
  const [items, setItems] = useState<Row[]>([]),
    [page, setPage] = useState(1),
    [total, setTotal] = useState(0);
  const [filter, setFilter] = useState<"" | Status>("");
  const [detail, setDetail] = useState<Detail | null>(null);
  const [nextStatus, setNextStatus] = useState<Status>("new");
  const [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false);
  const [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams({ page: String(page), status: filter });
      const res = await fetch(`/api/admin/messages?${query}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setItems(data.items);
      setTotal(data.total);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "دریافت پیام‌ها ممکن نشد.");
    } finally {
      setLoading(false);
    }
  }, [page, filter]);
  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);
  async function open(id: string) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/messages/${id}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setDetail(data);
      setNextStatus(data.status);
    } catch (e) {
      setError(e instanceof Error ? e.message : "دریافت پیام ممکن نشد.");
    } finally {
      setBusy(false);
    }
  }
  async function update() {
    if (!detail) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/admin/messages/${detail.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          status: nextStatus,
          updatedAt: detail.updatedAt,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setDetail(null);
      await load();
      setNotice("وضعیت پیام ذخیره شد.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "ذخیره ممکن نشد.");
    } finally {
      setBusy(false);
    }
  }
  async function retrySms() {
    if (!detail) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/messages/${detail.id}/sms`, {
        method: "POST",
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setDetail({ ...detail, sms: result.sms });
    } catch (e) {
      setError(e instanceof Error ? e.message : "بررسی اعلان ممکن نشد.");
    } finally {
      setBusy(false);
    }
  }
  const smsLabels: Record<Detail["sms"]["state"], string> = {
    disabled: "غیرفعال یا تنظیم‌نشده",
    pending: "در انتظار ارسال",
    sending: "در حال ارسال",
    sent:
      detail?.sms.provider === "mock"
        ? "ثبت‌شده در شبیه‌ساز محلی"
        : "پذیرفته‌شده توسط سرویس پیامک",
    failed: "ناموفق، قابل تلاش مجدد",
    unknown: "نتیجه نامشخص؛ نیازمند بررسی",
  };
  return (
    <Stack spacing={3}>
      <Box>
        <Typography className="eyebrow">ارتباط با مخاطبان</Typography>
        <Typography component="h1" variant="h4" sx={{ fontWeight: 700, mt: 1 }}>
          صندوق پیام‌ها
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          درخواست‌های تماس، مشاوره و استعلام را بررسی کنید.
        </Typography>
      </Box>
      {notice && <Alert severity="success">{notice}</Alert>}
      {error && !detail && (
        <Alert
          severity="error"
          action={<Button onClick={() => void load()}>تلاش دوباره</Button>}
        >
          {error}
        </Alert>
      )}
      <TextField
        select
        label="وضعیت"
        value={filter}
        onChange={(e) => {
          setPage(1);
          setFilter(e.target.value as "" | Status);
        }}
      >
        <MenuItem value="">همه پیام‌ها</MenuItem>
        {Object.entries(states).map(([key, label]) => (
          <MenuItem key={key} value={key}>
            {label}
          </MenuItem>
        ))}
      </TextField>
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
                <Box>
                  <Typography component="h2" variant="h6">
                    {item.name}
                  </Typography>
                  <Typography color="text.secondary">
                    {types[item.type]} · {states[item.status]}
                  </Typography>
                  <Typography color="text.secondary">
                    {date(item.createdAt)}
                  </Typography>
                </Box>
                <Button
                  type="button"
                  variant="outlined"
                  disabled={busy}
                  onClick={() => void open(item.id)}
                >
                  مشاهده جزئیات
                </Button>
              </Stack>
            </GlassCard>
          ))}
        </Stack>
      ) : (
        <GlassCard>
          <Typography>پیامی در این بخش وجود ندارد.</Typography>
        </GlassCard>
      )}
      <Stack direction="row" sx={{ gap: 2, alignItems: "center" }}>
        <Button
          disabled={page === 1 || loading}
          onClick={() => setPage(page - 1)}
        >
          قبلی
        </Button>
        <Typography>
          صفحه {page.toLocaleString("fa-IR")} · {total.toLocaleString("fa-IR")}{" "}
          پیام
        </Typography>
        <Button
          disabled={page * 20 >= total || loading}
          onClick={() => setPage(page + 1)}
        >
          بعدی
        </Button>
      </Stack>
      <Dialog
        open={!!detail}
        onClose={() => !busy && setDetail(null)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>جزئیات درخواست</DialogTitle>
        <DialogContent>
          {detail && (
            <Stack spacing={2} sx={{ pt: 1, overflowWrap: "anywhere" }}>
              {error && <Alert severity="error">{error}</Alert>}
              <Typography>نوع: {types[detail.type]}</Typography>
              <Typography>نام: {detail.name}</Typography>
              <Typography>
                راه ارتباطی: <bdi>{detail.contact}</bdi>
              </Typography>
              <Typography>زمان ثبت: {date(detail.createdAt)}</Typography>
              {detail.productType && (
                <Typography>نوع محصول: {detail.productType}</Typography>
              )}
              {detail.industryName && (
                <Typography>صنعت: {detail.industryName}</Typography>
              )}
              {detail.productTitle && (
                <Typography>محصول: {detail.productTitle}</Typography>
              )}
              {detail.serviceTitle && (
                <Typography>خدمت: {detail.serviceTitle}</Typography>
              )}
              <Typography>
                منبع: <bdi>{detail.sourcePath}</bdi>
              </Typography>
              <Typography component="h2" variant="h6">
                شرح درخواست
              </Typography>
              <Typography sx={{ whiteSpace: "pre-wrap" }}>
                {detail.body}
              </Typography>
              {detail.attachments.length > 0 && (
                <Box>
                  <Typography component="h2" variant="h6" sx={{ mb: 1 }}>
                    پیوست‌ها
                  </Typography>
                  <Stack spacing={1}>
                    {detail.attachments.map((file) => (
                      <Button
                        key={file.id}
                        component="a"
                        href={`/api/admin/messages/${detail.id}/attachments/${file.id}`}
                        variant="outlined"
                        sx={{
                          justifyContent: "flex-start",
                          overflowWrap: "anywhere",
                        }}
                      >
                        دریافت {file.name} ·{" "}
                        {(file.size / 1024).toLocaleString("fa-IR", {
                          maximumFractionDigits: 0,
                        })}{" "}
                        کیلوبایت
                      </Button>
                    ))}
                  </Stack>
                </Box>
              )}
              <Box className="settings-item">
                <Typography component="h2" variant="h6">
                  اعلان پیامکی مدیر
                </Typography>
                <Typography sx={{ mt: 1 }}>
                  {smsLabels[detail.sms.state]} · تعداد تلاش:{" "}
                  {detail.sms.attempts.toLocaleString("fa-IR")}
                </Typography>
                {detail.sms.reason === "configuration" && (
                  <Typography color="text.secondary">
                    تنظیمات سرویس کامل یا معتبر نیست.
                  </Typography>
                )}
                {detail.sms.state === "unknown" && (
                  <Typography color="text.secondary">
                    نتیجه ارسال تأیید نشده است. برای جلوگیری از ارسال تکراری،
                    ابتدا وضعیت را در سرویس‌دهنده بررسی کنید.
                  </Typography>
                )}
                {detail.sms.provider === "mock" && (
                  <Typography color="text.secondary">
                    حالت آزمایشی محلی؛ پیامک واقعی ارسال نمی‌شود.
                  </Typography>
                )}
                {["pending", "failed", "disabled"].includes(
                  detail.sms.state,
                ) && (
                  <Button
                    disabled={busy}
                    onClick={() => void retrySms()}
                    sx={{ mt: 1 }}
                  >
                    تلاش برای اعلان
                  </Button>
                )}
              </Box>
              <TextField
                select
                label="وضعیت پیگیری"
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as Status)}
              >
                {Object.entries(states).map(([key, label]) => (
                  <MenuItem key={key} value={key}>
                    {label}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button
            disabled={busy}
            onClick={() => {
              setDetail(null);
              setError("");
            }}
          >
            بستن
          </Button>
          <Button
            disabled={busy || !detail || nextStatus === detail.status}
            variant="contained"
            onClick={() => void update()}
          >
            ذخیره وضعیت
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
