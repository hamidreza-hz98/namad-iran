"use client";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Box } from "@mui/material";
import type {
  ExhibitionSlide,
  ExhibitionType,
} from "@/lib/content/exhibition-shared";

const labels: Record<ExhibitionType, string> = {
  products: "محصولات",
  services: "خدمات",
  industries: "صنایع",
  portfolio: "نمونه‌کارها",
};
const singular: Record<ExhibitionType, string> = {
  products: "محصول",
  services: "خدمت",
  industries: "صنعت",
  portfolio: "نمونه‌کار",
};
const artCaptions: Record<ExhibitionType, string> = {
  products: "برداشت آزاد از سیمرغ و البرز · شاهنامه",
  services: "برداشت آزاد از کاوهٔ آهنگر · شاهنامه",
  industries: "برداشت آزاد از شهرهای افسانه‌ای ایران · شاهنامه",
  portfolio: "برداشت آزاد از رستم و رخش · شاهنامه",
};
const fa = (n: number) => n.toLocaleString("fa-IR");
const motionQuery = "(prefers-reduced-motion: reduce)";
function subscribeMotion(callback: () => void) {
  const query = window.matchMedia(motionQuery);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}
const getReducedMotion = () => window.matchMedia(motionQuery).matches;
const getServerReducedMotion = () => true;
function Icon({
  name,
}: {
  name: "next" | "previous" | "play" | "pause" | "fullscreen" | "exit";
}) {
  const paths = {
    next: <path d="m14 6-6 6 6 6" />,
    previous: <path d="m10 6 6 6-6 6" />,
    play: <path d="m8 5 11 7-11 7z" />,
    pause: (
      <>
        <path d="M8 5v14M16 5v14" />
      </>
    ),
    fullscreen: <path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5" />,
    exit: <path d="m6 6 12 12M18 6 6 18" />,
  };
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}
export function ExhibitionViewer({
  type,
  slides,
  error = false,
}: {
  type: ExhibitionType;
  slides: ExhibitionSlide[];
  error?: boolean;
}) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [playPreference, setPlayPreference] = useState<boolean | null>(null);
  const reducedMotion = useSyncExternalStore(
    subscribeMotion,
    getReducedMotion,
    getServerReducedMotion,
  );
  const playing = playPreference ?? !reducedMotion;
  const [visible, setVisible] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [fullError, setFullError] = useState("");
  const touch = useRef<{ x: number; y: number } | null>(null);
  const total = slides.length;
  const next = useCallback(
    () => setIndex((i) => (total ? (i + 1) % total : 0)),
    [total],
  );
  const previous = useCallback(
    () => setIndex((i) => (total ? (i - 1 + total) % total : 0)),
    [total],
  );
  useEffect(() => {
    const change = () => setVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", change);
    return () => document.removeEventListener("visibilitychange", change);
  }, []);
  useEffect(() => {
    const change = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", change);
    return () => document.removeEventListener("fullscreenchange", change);
  }, []);
  useEffect(() => {
    if (!playing || !visible || total < 2) return;
    const timer = window.setTimeout(next, 7000);
    return () => window.clearTimeout(timer);
  }, [index, playing, visible, total, next]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
      const el = e.target as HTMLElement;
      if (
        ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) ||
        el.isContentEditable
      )
        return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        next();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        previous();
      } else if (
        e.key === " " &&
        el.tagName !== "BUTTON" &&
        el.tagName !== "A"
      ) {
        e.preventDefault();
        setPlayPreference(!playing);
      } else if (e.key === "Escape" && !document.fullscreenElement) {
        e.preventDefault();
        router.push(`/${type}`);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [next, previous, playing, router, type]);
  async function toggleFullscreen() {
    setFullError("");
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setFullError("نمایش تمام‌صفحه در این مرورگر در دسترس نیست.");
    }
  }
  const slide = slides[index];
  return (
    <main
      className="exhibition"
      data-exhibition-type={type}
      onTouchStart={(e) => {
        if (e.touches.length === 1)
          touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }}
      onTouchEnd={(e) => {
        if (!touch.current || e.changedTouches.length !== 1) {
          touch.current = null;
          return;
        }
        const dx = e.changedTouches[0].clientX - touch.current.x,
          dy = e.changedTouches[0].clientY - touch.current.y;
        touch.current = null;
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.3) {
          if (dx < 0) next();
          else previous();
        }
      }}
      onTouchCancel={() => {
        touch.current = null;
      }}
    >
      <div className="exhibition-atmosphere" aria-hidden="true" />
      <div className="exhibition-grain" aria-hidden="true" />
      <header className="exhibition-header">
        <Link
          className="exhibition-brand"
          href="/"
          aria-label="نماد ایران، صفحه اصلی"
        >
          <span className="exhibition-brand-mark">ن</span>
          <span>
            نماد ایران<small>نمایشگاه دیجیتال</small>
          </span>
        </Link>
        <div className="exhibition-header-actions">
          <button
            type="button"
            className="exhibition-icon-button exhibition-fullscreen"
            aria-label={fullscreen ? "خروج از تمام‌صفحه" : "نمایش تمام‌صفحه"}
            title={fullscreen ? "خروج از تمام‌صفحه" : "نمایش تمام‌صفحه"}
            onClick={toggleFullscreen}
          >
            <Icon name="fullscreen" />
          </button>
          <Link
            className="exhibition-close"
            href={`/${type}`}
            aria-label={`بستن کاتالوگ و بازگشت به ${labels[type]}`}
          >
            <span>بستن</span>
            <Icon name="exit" />
          </Link>
        </div>
      </header>
      {slide ? (
        <>
          <section
            className="exhibition-stage"
            aria-label="نمایش اسلاید"
            aria-live={playing ? "off" : "polite"}
          >
            <div className="exhibition-copy" key={`copy-${index}`}>
              <div className="exhibition-kicker">
                <span>✦</span> روایتی از هنر و بسته‌بندی{" "}
                <span className="exhibition-kicker-line" />
              </div>
              <div className="exhibition-collection">
                مجموعه {labels[type]} <span> / </span> {fa(slide.itemIndex)} از{" "}
                {fa(slide.itemTotal)}
              </div>
              <h1 title={slide.title}>{slide.title}</h1>
              {slide.description && (
                <p className="exhibition-description" title={slide.description}>
                  {slide.description}
                </p>
              )}
              <div className="exhibition-detail-row">
                <span className="exhibition-item-number">
                  {singular[type]} {fa(slide.itemIndex)}
                </span>
                <span className="exhibition-detail-divider" />
                <span>
                  {slide.imageTotal
                    ? `تصویر ${fa(slide.imageIndex)} از ${fa(slide.imageTotal)}`
                    : "بدون تصویر"}
                </span>
              </div>
              <Link
                className="exhibition-detail-link"
                href={`/${type}/${encodeURIComponent(slide.slug)}`}
              >
                مشاهده جزئیات <span aria-hidden="true">↖</span>
              </Link>
            </div>
            <div className="exhibition-artwork">
              <div className="exhibition-artwork-frame">
                <div className="exhibition-image-wrap" key={`image-${index}`}>
                  {slide.image ? (
                    <Box
                      component="img"
                      src={`/api/media/${slide.image}/large`}
                      srcSet={`/api/media/${slide.image}/thumb 360w, /api/media/${slide.image}/medium 960w, /api/media/${slide.image}/large 1920w`}
                      sizes="(max-width: 800px) 100vw, 58vw"
                      alt={slide.alt}
                    />
                  ) : (
                    <div className="exhibition-image-empty">
                      <span aria-hidden="true">✳</span>
                      <p>تصویری برای این مورد ثبت نشده است.</p>
                    </div>
                  )}
                </div>
                <span
                  className="exhibition-artwork-corner exhibition-corner-a"
                  aria-hidden="true"
                />
                <span
                  className="exhibition-artwork-corner exhibition-corner-b"
                  aria-hidden="true"
                />
              </div>
              <div className="exhibition-artwork-label">
                <span>نقش · روایت · ماندگاری</span>
                <span>
                  {fa(index + 1)} / {fa(total)}
                </span>
              </div>
            </div>
          </section>
          <footer className="exhibition-bottom">
            <div className="exhibition-controls">
              <button
                type="button"
                className="exhibition-control"
                onClick={previous}
                disabled={total < 2}
                aria-label="اسلاید قبلی"
                title="اسلاید قبلی"
              >
                <Icon name="previous" />
              </button>
              <button
                type="button"
                className="exhibition-control exhibition-control-primary"
                onClick={() => setPlayPreference(!playing)}
                disabled={total < 2}
                aria-label={playing ? "توقف پخش خودکار" : "شروع پخش خودکار"}
                title={playing ? "توقف پخش خودکار" : "شروع پخش خودکار"}
              >
                <Icon name={playing ? "pause" : "play"} />
              </button>
              <button
                type="button"
                className="exhibition-control"
                onClick={next}
                disabled={total < 2}
                aria-label="اسلاید بعدی"
                title="اسلاید بعدی"
              >
                <Icon name="next" />
              </button>
              <span className="exhibition-control-label">
                {playing ? "پخش خودکار" : "پخش متوقف"}
              </span>
            </div>
            <div className="exhibition-pagination">
              <span>
                {fa(index + 1)} <i>/</i> {fa(total)}
              </span>
              <div className="exhibition-progress" aria-hidden="true">
                <span
                  key={index}
                  className={playing && visible ? "is-playing" : ""}
                />
              </div>
            </div>
            <span className="exhibition-credit">{artCaptions[type]}</span>
          </footer>
        </>
      ) : (
        <div className="exhibition-empty" role="status">
          <span aria-hidden="true">✳</span>
          <h1>
            {error
              ? "نمایشگاه در دسترس نیست"
              : "هنوز محتوایی برای نمایش وجود ندارد"}
          </h1>
          <p>
            {error
              ? "دریافت اطلاعات ممکن نشد؛ کمی بعد دوباره تلاش کنید."
              : `پس از انتشار ${labels[type]}، تصاویر در این بخش نمایش داده می‌شوند.`}
          </p>
          <Link href={`/${type}`}>بازگشت به {labels[type]} ←</Link>
        </div>
      )}
      {fullError && (
        <div className="exhibition-error" role="status">
          {fullError}
        </div>
      )}
    </main>
  );
}
