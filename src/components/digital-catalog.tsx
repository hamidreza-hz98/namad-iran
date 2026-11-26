"use client";
import { plainText } from "@/lib/content/rich-text";
import { siteText, siteFormat } from "@/lib/content/site-copy";
import { usePublicCopy } from "@/components/public-copy-provider";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { Box, Button, Dialog, Typography } from "@mui/material";
import Link from "next/link";
type Image = { id: string; alt: string };
export type CatalogData = {
  title: string;
  description: string;
  images: Image[];
  color: string;
  material: "matte" | "metallic";
  detailHref: string;
  catalogHref: string;
};
function CatalogView({
  item,
  close,
  direct,
}: {
  item: CatalogData;
  close?: () => void;
  direct?: boolean;
}) {
  const editableCopy = usePublicCopy();
  const [index, setIndex] = useState(0);
  const start = useRef<{ x: number; y: number } | null>(null);
  const next = useCallback(
    () => setIndex((current) => Math.min(current + 1, item.images.length - 1)),
    [item.images.length],
  );
  const previous = useCallback(
    () => setIndex((current) => Math.max(current - 1, 0)),
    [],
  );
  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing)
        return;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        next();
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        previous();
      }
      if (direct && event.key === "Escape") {
        event.preventDefault();
        window.location.assign(item.detailHref);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [next, previous, direct, item.detailHref]);
  const visibleIndex = Math.min(index, Math.max(item.images.length - 1, 0));
  const image = item.images[visibleIndex];
  const color = /^#[a-f\d]{6}$/i.test(item.color) ? item.color : "#243e35";
  return (
    <div
      className={`catalog-view catalog-${item.material === "metallic" ? "metallic" : "matte"}`}
      style={{ "--catalog-color": color } as CSSProperties}
    >
      <header className="catalog-header">
        <Typography className="catalog-brand">
          {siteText(editableCopy, "39f45ec91506779d", "نماد ایران")}
          <span>
            {siteText(editableCopy, "ddd2ca9d1417f5ed", "کاتالوگ دیجیتال")}
          </span>
        </Typography>
        {direct ? (
          <Button
            component={Link}
            href={`${item.detailHref}#digital-catalog`}
            variant="outlined"
            aria-label={siteText(
              editableCopy,
              "89332c6b15193419",
              "بستن کاتالوگ و بازگشت به جزئیات",
            )}
          >
            {siteText(editableCopy, "a65d83fdcd21985d", "بستن")}
          </Button>
        ) : (
          <Button
            onClick={close}
            variant="outlined"
            autoFocus
            aria-label={siteText(
              editableCopy,
              "89332c6b15193419",
              "بستن کاتالوگ و بازگشت به جزئیات",
            )}
          >
            {siteText(editableCopy, "a65d83fdcd21985d", "بستن")}
          </Button>
        )}
      </header>
      <main className="catalog-main">
        <section className="catalog-copy">
          <Typography className="eyebrow">
            {siteText(editableCopy, "ce849b12b3149c3e", "نمایشگاه دیجیتال")}
          </Typography>
          <Typography
            component="h1"
            className="catalog-title"
            title={item.title}
          >
            {item.title}
          </Typography>
          {item.description && (
            <Typography
              className="catalog-description"
              title={plainText(item.description)}
            >
              {plainText(item.description)}
            </Typography>
          )}
          <div className="catalog-count" aria-live="polite">
            {item.images.length
              ? siteFormat(
                  editableCopy,
                  "77bf88def76b4ca2",
                  "تصویر {current} از {total}",
                  {
                    current: (visibleIndex + 1).toLocaleString("fa-IR"),
                    total: item.images.length.toLocaleString("fa-IR"),
                  },
                )
              : siteText(
                  editableCopy,
                  "cbeff14a7bab68de",
                  "تصویری برای این مورد ثبت نشده است.",
                )}
          </div>
        </section>
        <div
          className="catalog-stage"
          onTouchStart={(event) => {
            const touch = event.touches[0];
            if (event.touches.length === 1)
              start.current = { x: touch.clientX, y: touch.clientY };
          }}
          onTouchEnd={(event) => {
            if (!start.current || event.changedTouches.length !== 1) {
              start.current = null;
              return;
            }
            const touch = event.changedTouches[0],
              dx = touch.clientX - start.current.x,
              dy = touch.clientY - start.current.y;
            start.current = null;
            if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.3) {
              if (dx < 0) next();
              else previous();
            }
          }}
          onTouchCancel={() => {
            start.current = null;
          }}
        >
          {image ? (
            <Box
              component="img"
              key={image.id}
              src={`/api/media/${image.id}/large`}
              srcSet={`/api/media/${image.id}/thumb 360w, /api/media/${image.id}/medium 960w, /api/media/${image.id}/large 1920w`}
              sizes="(max-width: 899px) 100vw, 65vw"
              alt={image.alt || item.title}
            />
          ) : (
            <div className="catalog-empty" role="status">
              {siteText(
                editableCopy,
                "40b314c1e9e9abbc",
                "هنوز تصویری برای نمایش ثبت نشده است.",
              )}
            </div>
          )}
        </div>
      </main>
      <footer className="catalog-footer">
        <div
          className="catalog-controls"
          role="group"
          aria-label={siteText(
            editableCopy,
            "57529ad927fc0978",
            "پیمایش تصاویر",
          )}
        >
          <Button
            variant="outlined"
            disabled={visibleIndex <= 0 || item.images.length < 2}
            onClick={previous}
          >
            {siteText(editableCopy, "9636234f54376e6c", "تصویر قبلی")}
          </Button>
          <Button
            variant="outlined"
            disabled={
              visibleIndex >= item.images.length - 1 || item.images.length < 2
            }
            onClick={next}
          >
            {siteText(editableCopy, "6ac053429eb5676b", "تصویر بعدی")}
          </Button>
        </div>
        {!direct && (
          <Button component={Link} href={item.catalogHref} variant="text">
            {siteText(editableCopy, "70fdf1dabc578bd6", "بازکردن نشانی مستقل")}
          </Button>
        )}
      </footer>
    </div>
  );
}
export function CatalogLauncher({ item }: { item: CatalogData }) {
  const editableCopy = usePublicCopy();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        id="digital-catalog"
        variant="outlined"
        onClick={() => setOpen(true)}
        sx={{ mt: 3 }}
      >
        {siteText(editableCopy, "ddd2ca9d1417f5ed", "کاتالوگ دیجیتال")}{" "}
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        fullScreen
        slotProps={{
          paper: {
            dir: "rtl",
            "aria-label": siteFormat(
              editableCopy,
              "b23955d677f3a88f",
              "کاتالوگ دیجیتال {title}",
              { title: item.title },
            ),
          },
        }}
      >
        <CatalogView item={item} close={() => setOpen(false)} />
      </Dialog>
    </>
  );
}
export function DirectCatalog({ item }: { item: CatalogData }) {
  return <CatalogView item={item} direct />;
}
