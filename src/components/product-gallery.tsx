"use client";
import { siteText, siteFormat } from "@/lib/content/site-copy";
import { usePublicCopy } from "@/components/public-copy-provider";
import { useCallback, useEffect, useRef, useState } from "react";
import { Box, Button, Dialog, Typography } from "@mui/material";

export function ProductGallery({
  images,
}: {
  images: { id: string; alt: string }[];
}) {
  const editableCopy = usePublicCopy();
  const [selected, setSelected] = useState(0);
  const [open, setOpen] = useState(false);
  const [magnified, setMagnified] = useState(false);
  const start = useRef<{ x: number; y: number } | null>(null);
  const visibleIndex = Math.min(selected, Math.max(images.length - 1, 0));
  const current = images[visibleIndex];
  const next = useCallback(() => {
    setMagnified(false);
    setSelected((index) => Math.min(index + 1, images.length - 1));
  }, [images.length]);
  const previous = useCallback(() => {
    setMagnified(false);
    setSelected((index) => Math.max(Math.min(index, images.length - 1) - 1, 0));
  }, [images.length]);
  useEffect(() => {
    if (!open) return;
    function key(event: KeyboardEvent) {
      if (
        magnified ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.isComposing
      )
        return;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        next();
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        previous();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open, magnified, next, previous]);
  if (!current)
    return (
      <Box
        className="category-placeholder category-detail-image"
        aria-label={siteText(
          editableCopy,
          "ae92d24204e144a1",
          "تصویری ثبت نشده است",
        )}
      >
        ◇
      </Box>
    );
  const srcSet = `/api/media/${current.id}/thumb 360w, /api/media/${current.id}/medium 960w, /api/media/${current.id}/large 1920w`;
  return (
    <div className="product-gallery">
      <button
        type="button"
        className="gallery-zoom-trigger"
        onClick={() => setOpen(true)}
        aria-label={siteText(
          editableCopy,
          "53496b6a28f245e3",
          "بزرگ‌نمایی تصویر",
        )}
      >
        <Box
          component="img"
          className="product-gallery-main"
          src={`/api/media/${current.id}/medium`}
          srcSet={srcSet}
          sizes="(max-width: 899px) 100vw, 50vw"
          alt={
            current.alt ||
            siteText(editableCopy, "2b7145efa95d2ace", "تصویر بسته‌بندی")
          }
        />
        <span className="gallery-zoom-hint" aria-hidden="true">
          {siteText(editableCopy, "226a26a8ceceda1a", "بزرگ‌نمایی ⤢")}{" "}
        </span>
      </button>
      <div
        className="product-gallery-thumbs"
        role="group"
        aria-label={siteText(editableCopy, "ed68308012950ab2", "تصاویر گالری")}
      >
        {images.map((image, index) => (
          <Button
            key={`${image.id}-${index}`}
            aria-label={siteFormat(
              editableCopy,
              "35ae0554952e1a0d",
              "نمایش تصویر {current} از {total}",
              { current: index + 1, total: images.length },
            )}
            aria-pressed={index === visibleIndex}
            onClick={() => setSelected(index)}
            className="product-thumb"
          >
            <Box
              component="img"
              src={`/api/media/${image.id}/thumb`}
              alt=""
              loading="lazy"
            />
          </Button>
        ))}
      </div>
      <Typography color="text.secondary" variant="body2">
        {siteText(editableCopy, "61df3e3759e5b9ab", "تصویر")}{" "}
        {(visibleIndex + 1).toLocaleString("fa-IR")}{" "}
        {siteText(editableCopy, "abee6a128a609999", "از")}{" "}
        {images.length.toLocaleString("fa-IR")}
      </Typography>
      <Dialog
        open={open}
        onClose={() => {
          setOpen(false);
          setMagnified(false);
        }}
        fullScreen
        slotProps={{
          paper: {
            dir: "rtl",
            className: "gallery-zoom-dialog",
            "aria-label": siteText(
              editableCopy,
              "765b6bc660d32511",
              "بزرگ‌نمایی تصاویر",
            ),
          },
        }}
      >
        <header className="gallery-zoom-header">
          <Typography component="p" aria-live="polite">
            {siteText(editableCopy, "61df3e3759e5b9ab", "تصویر")}{" "}
            {(visibleIndex + 1).toLocaleString("fa-IR")}{" "}
            {siteText(editableCopy, "abee6a128a609999", "از")}{" "}
            {images.length.toLocaleString("fa-IR")}
          </Typography>
          <Button
            autoFocus
            variant="outlined"
            onClick={() => {
              setOpen(false);
              setMagnified(false);
            }}
            aria-label={siteText(
              editableCopy,
              "9a66fe7857e840be",
              "بستن بزرگ‌نمایی",
            )}
          >
            {siteText(editableCopy, "143ef463fb401955", "بستن ✕")}{" "}
          </Button>
        </header>
        <div
          className={`gallery-zoom-stage${magnified ? " is-magnified" : ""}`}
          tabIndex={magnified ? 0 : undefined}
          aria-label={
            magnified
              ? "نمای نزدیک؛ برای جابه‌جایی از پیمایش استفاده کنید"
              : undefined
          }
          onTouchStart={(event) => {
            const touch = event.touches[0];
            start.current =
              !magnified && event.touches.length === 1
                ? { x: touch.clientX, y: touch.clientY }
                : null;
          }}
          onTouchEnd={(event) => {
            if (!start.current || event.changedTouches.length !== 1) {
              start.current = null;
              return;
            }
            const touch = event.changedTouches[0];
            const dx = touch.clientX - start.current.x;
            const dy = touch.clientY - start.current.y;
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
          <Box
            component="img"
            src={`/api/media/${current.id}/medium`}
            srcSet={srcSet}
            sizes={magnified ? "200vw" : "100vw"}
            alt={
              current.alt ||
              siteText(editableCopy, "2b7145efa95d2ace", "تصویر بسته‌بندی")
            }
          />
        </div>
        <footer
          className="gallery-zoom-controls"
          role="group"
          aria-label={siteText(
            editableCopy,
            "d74a809156b50cad",
            "پیمایش تصاویر",
          )}
        >
          <Button
            variant="outlined"
            aria-pressed={magnified}
            onClick={() => setMagnified((value) => !value)}
          >
            {magnified ? "نمای کامل" : "نمای نزدیک جزئیات"}
          </Button>
          <Button
            variant="outlined"
            disabled={visibleIndex === 0}
            onClick={previous}
          >
            {siteText(editableCopy, "a2130b8cc0590bf3", "تصویر قبلی")}{" "}
          </Button>
          <Button
            variant="outlined"
            disabled={visibleIndex >= images.length - 1}
            onClick={next}
          >
            {siteText(editableCopy, "ee88b5618ed8ddce", "تصویر بعدی")}{" "}
          </Button>
        </footer>
      </Dialog>
    </div>
  );
}
