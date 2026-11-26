"use client";
import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Box,
  Button,
  Container,
  Drawer,
  IconButton,
  Stack,
  Typography,
} from "@mui/material";
import { GlassCard } from "./ui";
const navigation = [
  {
    href: "/admin",
    label: "داشبورد",
    icon: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  },
  {
    href: "/admin/media",
    label: "رسانه‌ها",
    icon: "M4 4h16v16H4z M4 16l5-5 4 4 3-3 4 4 M15 8h.01",
  },
  {
    href: "/admin/products",
    label: "محصولات",
    icon: "M12 3 3 7.5v9L12 21l9-4.5v-9L12 3z M3 7.5 12 12l9-4.5 M12 12v9",
  },
  {
    href: "/admin/services",
    label: "خدمات",
    icon: "M14 6a4 4 0 0 0-5 5L3 17l4 4 6-6a4 4 0 0 0 5-5l-3 3-3-3 2-4z",
  },
  {
    href: "/admin/portfolio",
    label: "نمونه‌کارها",
    icon: "M3 7h18v13H3z M8 7V4h8v3 M3 12h18",
  },
  {
    href: "/admin/taxonomy",
    label: "ویژگی‌ها",
    icon: "M4 7h10 M18 7h2 M4 17h2 M10 17h10 M14 4v6 M10 14v6",
  },
  {
    href: "/admin/catalog/categories",
    label: "دسته‌بندی‌ها",
    icon: "M3 5h8v6H3z M13 5h8v6h-8z M3 13h8v6H3z M13 13h8v6h-8z",
  },
  {
    href: "/admin/catalog/industries",
    label: "صنایع",
    icon: "M3 21V9l6 3V9l6 3V4h5v17H3z M7 17h1 M11 17h1 M16 17h1",
  },
  {
    href: "/admin/messages",
    label: "صندوق پیام‌ها",
    icon: "M3 5h18v14H3z M3 6l9 7 9-7",
  },
  {
    href: "/admin/banners",
    label: "بنرها",
    icon: "M4 4h16v16H4z M4 15l5-5 4 4 3-3 4 4 M15 8h.01",
  },
  {
    href: "/admin/settings",
    label: "تنظیمات سایت",
    icon: "M12 3v2 M12 19v2 M3 12h2 M19 12h2 M5.6 5.6 7 7 M17 17l1.4 1.4 M18.4 5.6 17 7 M7 17l-1.4 1.4 M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z",
  },
  {
    href: "/",
    label: "مشاهده سایت",
    icon: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  },
];

function MenuIcon({ path }: { path: string }) {
  return (
    <svg
      aria-hidden="true"
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  );
}
export function AdminPanel({
  username,
  children,
  title = "داشبورد",
}: {
  username: string;
  children?: React.ReactNode;
  title?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function logout() {
    if (
      !window.dispatchEvent(
        new Event("admin:before-leave", { cancelable: true }),
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/logout", { method: "POST" });
      if (!response.ok) {
        setError("خروج انجام نشد؛ دوباره تلاش کنید.");
        return;
      }
      router.replace("/admin/login");
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  }
  const menu = (
    <Stack
      spacing={0.5}
      sx={{ p: 2 }}
      component="nav"
      aria-label="ناوبری مدیریت"
    >
      <Typography sx={{ fontWeight: 700, px: 1, pt: 1, pb: 2 }}>
        نماد ایران · مدیریت
      </Typography>
      {navigation.map((item) => (
        <Button
          key={item.href}
          component={Link}
          href={item.href}
          onClick={() => setOpen(false)}
          aria-current={
            item.href !== "/" && pathname === item.href ? "page" : undefined
          }
          sx={{
            justifyContent: "flex-start",
            gap: 1.5,
            px: 1.5,
            py: 0.85,
            minHeight: 40,
            fontSize: "0.875rem",
            borderRadius: 2,
            color: "text.secondary",
            '&[aria-current="page"]': {
              color: "primary.main",
              bgcolor: "rgba(229, 201, 150, 0.1)",
            },
          }}
        >
          <MenuIcon path={item.icon} />
          {item.label}
        </Button>
      ))}
    </Stack>
  );
  return (
    <div className="admin-page">
      <Box component="aside" className="admin-live-sidebar">
        {menu}
      </Box>
      <Drawer
        anchor="left"
        open={open}
        onClose={() => setOpen(false)}
        slotProps={{
          paper: {
            id: "admin-mobile-menu",
            role: "dialog",
            "aria-modal": true,
            sx: { width: "min(85vw, 320px)" },
            "aria-label": "منوی مدیریت",
          },
        }}
      >
        <IconButton
          aria-label="بستن منوی مدیریت"
          onClick={() => setOpen(false)}
          sx={{ alignSelf: "flex-end", m: 1 }}
        >
          ×
        </IconButton>
        {menu}
      </Drawer>
      <Box className="admin-main">
        <header className="admin-top">
          <IconButton
            aria-label="باز کردن منوی مدیریت"
            aria-expanded={open}
            aria-controls={open ? "admin-mobile-menu" : undefined}
            onClick={() => setOpen(true)}
            sx={{ display: { md: "none" } }}
          >
            ☰
          </IconButton>
          <Typography sx={{ fontWeight: 700 }}>{title}</Typography>
          <Box
            sx={{
              marginInlineStart: "auto",
              display: "flex",
              alignItems: "center",
              gap: 1.5,
            }}
          >
            <Typography
              color="text.secondary"
              component="span"
              sx={{ direction: "ltr", unicodeBidi: "isolate" }}
            >
              {username}
            </Typography>
            <IconButton
              aria-label="خروج از حساب"
              title="خروج از حساب"
              onClick={logout}
              disabled={busy}
            >
              <MenuIcon path="M12 2v10 M6.3 5.6a9 9 0 1 0 11.4 0" />
            </IconButton>
          </Box>
        </header>
        {error && (
          <Typography role="alert" color="error.light" sx={{ px: 3, pt: 2 }}>
            {error}
          </Typography>
        )}
        <Container maxWidth="lg" sx={{ py: { xs: 4, md: 7 } }}>
          {children || (
            <>
              <Typography className="eyebrow">نمای کلی</Typography>
              <Typography
                component="h1"
                variant="h4"
                sx={{ fontWeight: 700, mt: 1, mb: 2 }}
              >
                به فضای مدیریت خوش آمدید
              </Typography>
              <Typography color="text.secondary" sx={{ mb: 4 }}>
                از اینجا می‌توانید به بخش‌های مدیریت سایت دسترسی داشته باشید.
              </Typography>
              <GlassCard>
                <Typography component="h2" variant="h6">
                  پنل مدیریت نماد ایران
                </Typography>
                <Typography color="text.secondary">
                  بخش‌های مدیریت محتوا در مراحل بعدی پروژه اضافه خواهند شد.
                </Typography>
              </GlassCard>
            </>
          )}
        </Container>
      </Box>
    </div>
  );
}
