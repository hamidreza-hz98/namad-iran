"use client";
import { PublicFooter } from "./public-footer";
import { siteText } from "@/lib/content/site-copy";
import { usePublicCopy } from "@/components/public-copy-provider";
import { SearchBox } from "./search-box";
import type { MegaItem, MegaMenus } from "@/lib/content/mega-menu";

import { useState } from "react";
import Link from "next/link";
import {
  Box,
  Button,
  Container,
  Divider,
  Drawer,
  IconButton,
  Stack,
  Typography,
} from "@mui/material";
type PublicShellSettings = {
  navigation: { path: string; label: string; active: boolean; order: number }[];
  footer: { text: string };
  contact: {
    phone: string;
    email?: string;
    address?: string;
    hours?: string;
    mapUrl?: string;
    messengerUrl: string;
    messengers: { label: string; url: string }[];
  };
};
import { defaultNav } from "@/lib/content/settings-shared";
import { safePhone } from "@/lib/content/safe-links";
export function PublicShellClient({
  children,
  settings,
  megaMenus = {},
}: {
  children: React.ReactNode;
  settings: PublicShellSettings;
  megaMenus?: MegaMenus;
}) {
  const editableCopy = usePublicCopy();
  const nav = settings.navigation
    .filter(
      (item) =>
        item.active &&
        item.label &&
        defaultNav.some((entry) => entry.path === item.path),
    )
    .sort((a, b) => a.order - b.order || a.path.localeCompare(b.path));
  const phone = safePhone(settings.contact.phone);
  const [open, setOpen] = useState(false);
  const [expandedMenu, setExpandedMenu] = useState<string | null>(null);
  return (
    <>
      <a className="skip-link" href="#main-content">
        {siteText(editableCopy, "439dc84e18268388", "رفتن به محتوای اصلی")}{" "}
      </a>
      <Box
        component="header"
        className="site-header"
        onMouseLeave={() => setExpandedMenu(null)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && expandedMenu) {
            event.preventDefault();
            setExpandedMenu(null);
            document
              .getElementById(`mega-trigger-${expandedMenu.slice(1)}`)
              ?.focus();
          }
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null))
            setExpandedMenu(null);
        }}
      >
        <Container maxWidth="xl">
          <Stack
            direction="row"
            sx={{
              minHeight: 82,
              gap: 2,
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Link
              href="/"
              className="brand"
              aria-label={siteText(
                editableCopy,
                "92050d650ac4164c",
                "نماد ایران، صفحه اصلی",
              )}
            >
              <span className="brand-mark" aria-hidden="true">
                {siteText(editableCopy, "71072bc0f37a30ce", "ن")}{" "}
              </span>
              <span>
                {siteText(editableCopy, "7ae60f35127afd9d", "نماد ایران")}
                <small>
                  {siteText(
                    editableCopy,
                    "7d273487705f2539",
                    "چاپ و بسته‌بندی",
                  )}
                </small>
              </span>
            </Link>
            <Box
              component="nav"
              aria-label={siteText(
                editableCopy,
                "7f04be5aa264cb08",
                "ناوبری اصلی",
              )}
              sx={{
                display: { xs: "none", xl: "flex" },
                gap: 2,
                maxWidth: "70%",
                alignItems: "center",
              }}
            >
              {nav.map((item) => {
                const hasMenu = !!megaMenus[item.path]?.length;
                return (
                  <div
                    key={item.path}
                    className="mega-nav-item"
                    onMouseEnter={() =>
                      setExpandedMenu(hasMenu ? item.path : null)
                    }
                  >
                    <Link
                      className="nav-link"
                      href={item.path}
                      onClick={() => setExpandedMenu(null)}
                    >
                      {item.label}
                    </Link>
                    {hasMenu && (
                      <button
                        type="button"
                        id={`mega-trigger-${item.path.slice(1)}`}
                        className="mega-toggle"
                        aria-label={`نمایش زیرمنوی ${item.label}`}
                        aria-expanded={expandedMenu === item.path}
                        aria-controls={`mega-panel-${item.path.slice(1)}`}
                        onClick={() =>
                          setExpandedMenu(
                            expandedMenu === item.path ? null : item.path,
                          )
                        }
                      >
                        <MenuChevron />
                      </button>
                    )}
                  </div>
                );
              })}
            </Box>
            <Button
              component={Link}
              href="/contact"
              variant="outlined"
              sx={{ display: { xs: "none", xl: "inline-flex" } }}
            >
              {siteText(editableCopy, "466a7d314f71b238", "تماس با ما")}{" "}
            </Button>
            <Box sx={{ display: { xs: "none", xl: "block" } }}>
              <SearchBox />
            </Box>
            <IconButton
              aria-label={siteText(
                editableCopy,
                "3275e43d3c458cd2",
                "باز کردن منو",
              )}
              aria-expanded={open}
              aria-controls={open ? "mobile-navigation" : undefined}
              onClick={() => setOpen(true)}
              sx={{
                display: { xl: "none" },
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 3,
                width: 48,
                height: 48,
              }}
            >
              <span aria-hidden="true" className="menu-icon">
                ☰
              </span>
            </IconButton>
          </Stack>
        </Container>
        {nav.map(
          (item) =>
            expandedMenu === item.path &&
            !!megaMenus[item.path]?.length && (
              <div
                key={item.path}
                className="mega-panel"
                id={`mega-panel-${item.path.slice(1)}`}
              >
                <div className="mega-panel-heading">
                  <div>
                    <span>کشف کنید</span>
                    <h2>{item.label}</h2>
                  </div>
                  <Link href={item.path} onClick={() => setExpandedMenu(null)}>
                    مشاهده همه {item.label} <span aria-hidden="true">←</span>
                  </Link>
                </div>
                <MegaCards
                  items={megaMenus[item.path]}
                  onNavigate={() => setExpandedMenu(null)}
                />
              </div>
            ),
        )}
      </Box>
      <Drawer
        anchor="left"
        open={open}
        onClose={() => setOpen(false)}
        slotProps={{
          paper: {
            id: "mobile-navigation",
            role: "dialog",
            "aria-modal": true,
            "aria-label": siteText(
              editableCopy,
              "5059f0967d66f230",
              "منوی اصلی",
            ),
            sx: { width: "min(85vw, 340px)", p: 3 },
          },
        }}
      >
        <Stack spacing={2}>
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Typography sx={{ fontWeight: 700 }}>
              {siteText(editableCopy, "920e5ac6434c49b1", "منوی نماد ایران")}
            </Typography>
            <IconButton
              aria-label={siteText(
                editableCopy,
                "6df67561a5aa48a7",
                "بستن منو",
              )}
              onClick={() => setOpen(false)}
            >
              ×
            </IconButton>
          </Box>
          <Divider />
          <SearchBox />
          {nav.map((item) =>
            megaMenus[item.path]?.length ? (
              <details className="mobile-mega" key={item.path}>
                <summary>
                  {item.label}
                  <MenuChevron />
                </summary>
                <MegaCards
                  items={megaMenus[item.path]}
                  onNavigate={() => setOpen(false)}
                />
                <Button
                  component={Link}
                  href={item.path}
                  onClick={() => setOpen(false)}
                >
                  مشاهده همه {item.label}
                </Button>
              </details>
            ) : (
              <Button
                key={item.path}
                component={Link}
                href={item.path}
                onClick={() => setOpen(false)}
                sx={{ justifyContent: "flex-start" }}
              >
                {item.label}
              </Button>
            ),
          )}
        </Stack>
      </Drawer>
      {children}
      {phone && (
        <a
          className="quick-contact"
          href={`tel:${phone}`}
          aria-label={siteText(
            editableCopy,
            "a7659bbe06dfc277",
            "تماس سریع با نماد ایران",
          )}
        >
          {siteText(editableCopy, "6da6eac11d3600fa", "تماس سریع")}{" "}
        </a>
      )}
      <PublicFooter
        navigation={nav}
        footer={settings.footer}
        contact={settings.contact}
      />
    </>
  );
}
function MenuChevron() {
  return (
    <svg
      className="mega-chevron"
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
function MegaCards({
  items,
  onNavigate,
}: {
  items: MegaItem[];
  onNavigate: () => void;
}) {
  return (
    <div className="mega-grid">
      {items.map((item) => (
        <Link
          key={item.href}
          className="mega-card"
          href={item.href}
          onClick={onNavigate}
        >
          <span className="mega-card-image">
            {item.image ? (
              <Box
                component="img"
                src={`/api/media/${item.image}/thumb`}
                alt=""
                loading="lazy"
              />
            ) : (
              <span aria-hidden="true">✳</span>
            )}
          </span>
          <span className="mega-card-title">{item.title}</span>
          <span className="mega-card-arrow" aria-hidden="true">
            ↖
          </span>
        </Link>
      ))}
    </div>
  );
}
export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <Box className="admin-shell">
      <Box component="aside" className="admin-sidebar">
        <Typography sx={{ fontWeight: 700 }}>فضای مدیریت</Typography>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ mt: 1, mb: 3 }}
        >
          نمایش ساختار رابط
        </Typography>
        <Box
          component="nav"
          aria-label="ناوبری نمونه مدیریت"
          sx={{ display: "flex", flexDirection: "column", gap: 1 }}
        >
          <a href="#admin-preview">نمای کلی</a>
          <a href="#components">اجزای رابط</a>
          <a href="#states">وضعیت‌ها</a>
        </Box>
      </Box>
      <Box component="section" className="admin-content">
        {children}
      </Box>
    </Box>
  );
}
