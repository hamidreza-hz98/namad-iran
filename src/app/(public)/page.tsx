import { RichContent } from "@/components/rich-content";
import { plainText } from "@/lib/content/rich-text";
import { siteText } from "@/lib/content/site-copy";
import { HomeVideo } from "@/lib/video/model";
import { connectDatabase } from "@/lib/db/connect";
import { homeText } from "@/lib/content/home-copy";
import { cachedBanners } from "@/lib/content/banner-cache";
import { safeBannerLink } from "@/lib/content/banners";
import { getPublicSettings } from "@/lib/content/settings-cache";
import { staticMetadata } from "@/lib/content/static-metadata";
import { absolutePublicUrl } from "@/lib/content/seo";
import { PublicShell } from "@/components/shells";
import { cachedPortfolioList } from "@/lib/content/portfolio-cache";
import { PersianUnboxing, HomeEnding } from "@/components/persian-unboxing";
import Link from "next/link";
import { Box } from "@mui/material";

export const dynamic = "force-dynamic";
export const generateMetadata = () => staticMetadata("home");
export default async function Home() {
  const editableCopy = (await getPublicSettings()).siteCopy;
  const settings = await getPublicSettings();
  const siteUrl = absolutePublicUrl("/");
  const logos = settings.logos
    .filter(
      (logo) =>
        logo.active && logo.permitted && /^[a-f0-9]{24}$/i.test(logo.image),
    )
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
  let featured: Awaited<ReturnType<typeof cachedPortfolioList>>["items"] = [];
  let banners: Awaited<ReturnType<typeof cachedBanners>>["items"] = [];
  let hasVideo = false;
  if (process.env.MONGODB_URI) {
    const [projectsResult, bannersResult, videoResult] =
      await Promise.allSettled([
        cachedPortfolioList(1, true),
        cachedBanners(),
        connectDatabase().then(() =>
          HomeVideo.exists({ key: "home", published: true }),
        ),
      ]);
    if (projectsResult.status === "fulfilled")
      featured = projectsResult.value.items;
    if (bannersResult.status === "fulfilled")
      banners = bannersResult.value.items;
    if (videoResult.status === "fulfilled") hasVideo = !!videoResult.value;
  }
  return (
    <PublicShell>
      {siteUrl && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: siteText(editableCopy, "7589b29c9905eb26", "نماد ایران"),
              url: siteUrl,
              inLanguage: "fa",
            }).replace(/</g, "\\u003c"),
          }}
        />
      )}
      <main id="main-content">
        <PersianUnboxing>
          <section className="journey-panel journey-hero">
            <div className="journey-copy">
              <span className="journey-overline">
                {homeText(settings.homeCopy, "heroEyebrow")} <i />{" "}
                {siteText(editableCopy, "2f4fee126eef9f82", "هنرِ گشودن")}{" "}
              </span>
              <h1>
                {settings.home.title || (
                  <>
                    {siteText(editableCopy, "073df1f6b9bd5829", "هر جعبه،")}{" "}
                    <br />
                    <em>
                      {siteText(editableCopy, "c0496c35fcf43c5f", "یک داستان")}
                    </em>
                    <br />
                    {siteText(
                      editableCopy,
                      "7f74db5a6d05ba90",
                      "در خود دارد.",
                    )}{" "}
                  </>
                )}
              </h1>
              <div>
                <RichContent
                  value={
                    settings.home.description ||
                    siteText(
                      editableCopy,
                      "52176a9f39ce3cd7",
                      "از ایده تا محصول نهایی؛ همراه شما در مهندسی، طراحی و اجرای چاپ و بسته‌بندی.",
                    )
                  }
                />
              </div>
              <div className="journey-actions">
                <Link href="/products">
                  {homeText(settings.homeCopy, "productsButton")} ↖
                </Link>
                <Link href="/consultation">
                  {homeText(settings.homeCopy, "consultationButton")} ↖
                </Link>
              </div>
              <a href="#journey-open" className="journey-scroll">
                {siteText(editableCopy, "77ce98c77d4f6476", "پایین بکشید")}{" "}
                <span>↓</span>
              </a>
            </div>
            <span className="journey-index">
              {siteText(editableCopy, "ce2c6620ff6b656e", "۰۱ / روایت یک ایده")}
            </span>
          </section>
          <section
            id="journey-open"
            data-scene="open"
            className="journey-panel journey-open"
          >
            <div className="journey-copy">
              <span className="journey-overline">
                {homeText(settings.homeCopy, "storyEyebrow")} <i />{" "}
                {siteText(editableCopy, "b0e4f655dfc6e938", "۰۲")}{" "}
              </span>
              <h2>
                {homeText(settings.homeCopy, "storyTitle")}{" "}
                <em>{homeText(settings.homeCopy, "storyTitleAccent")}</em>
              </h2>
              <RichContent
                value={homeText(settings.homeCopy, "storyDescription")}
              />
              <Link className="journey-text-link" href="/consultation">
                {homeText(settings.homeCopy, "storyLink")} ↖
              </Link>
              <div className="journey-material">
                <span>{homeText(settings.homeCopy, "materialEyebrow")}</span>
                <strong>{homeText(settings.homeCopy, "materialTitle")}</strong>
                <small>
                  {homeText(settings.homeCopy, "materialDescription")}
                </small>
              </div>
            </div>
            <span className="journey-index">
              {siteText(editableCopy, "e79fbe878103689b", "۰۲ / لحظهٔ گشودن")}
            </span>
          </section>
          <section data-scene="tube" className="journey-panel journey-tube">
            <div className="journey-copy">
              <span className="journey-overline">
                {siteText(editableCopy, "154771fda0cc78c8", "فرم، رنگ، هویت")}{" "}
                <i /> {siteText(editableCopy, "76d3339f9c2fc352", "۰۳")}{" "}
              </span>
              <h2>
                {siteText(
                  editableCopy,
                  "14507ffb5af36cf5",
                  "برای ایده‌های شما،",
                )}{" "}
                <em>
                  {siteText(
                    editableCopy,
                    "30856a453111f020",
                    "بی‌انتها شکل داریم.",
                  )}
                </em>
              </h2>
              <div>
                <RichContent
                  value={siteText(
                    editableCopy,
                    "d92865ab817373b0",
                    "از جعبه تا بسته‌بندی استوانه‌ای، هر فرم با نقش و جنس خود داستان متفاوتی را روایت می‌کند.",
                  )}
                />
              </div>
              <Link className="journey-text-link" href="/products">
                {siteText(
                  editableCopy,
                  "59479ec17cc38dfd",
                  "کشف محصولات ↖",
                )}{" "}
              </Link>
            </div>
            <span className="journey-index">
              {siteText(editableCopy, "ec5ffb8ff58e09a5", "۰۳ / دنیای فرم‌ها")}
            </span>
          </section>
          <section className="journey-panel journey-about" id="about">
            <div className="journey-copy">
              <span className="journey-overline">
                {homeText(settings.homeCopy, "aboutEyebrow")} <i />{" "}
                {siteText(editableCopy, "dad68108fbd334aa", "۰۴")}{" "}
              </span>
              <h2>
                {settings.about.title ||
                  siteText(
                    editableCopy,
                    "387b2943a81f5836",
                    "جایی که کیفیت ساخت با هنر طراحی گره می‌خورد.",
                  )}
              </h2>
              <div>
                <RichContent
                  value={
                    settings.about.description ||
                    siteText(
                      editableCopy,
                      "6e3ba0c70284316b",
                      "نماد ایران با تمرکز بر مهندسی چاپ و بسته‌بندی، راهکارهایی برای معرفی شایسته محصولات ارائه می‌کند.",
                    )
                  }
                />
              </div>
              <Link className="journey-text-link" href="/about">
                {siteText(
                  editableCopy,
                  "f51eb1f747ffcb5d",
                  "بیشتر درباره ما ↖",
                )}{" "}
              </Link>
            </div>
            <span className="journey-index">
              {siteText(editableCopy, "dfa723856379d9ff", "۰۴ / با هم بسازیم")}
            </span>
          </section>
          <section
            className="journey-gallery"
            data-scene="portfolio"
            aria-labelledby="journey-gallery-heading"
          >
            <div className="journey-gallery-inner">
              <div className="journey-gallery-head">
                <span className="journey-overline">
                  {homeText(settings.homeCopy, "galleryEyebrow")} <i />{" "}
                  {siteText(editableCopy, "472095d874f0a6ce", "۰۵")}{" "}
                </span>
                <h2 id="journey-gallery-heading">
                  {homeText(settings.homeCopy, "galleryTitle")}
                </h2>
                <p>{homeText(settings.homeCopy, "galleryHint")}</p>
              </div>
              <div
                className="journey-gallery-track"
                tabIndex={0}
                role="region"
                aria-label={siteText(
                  editableCopy,
                  "2be8b22f0b5779da",
                  "گالری نمونه‌کارها",
                )}
              >
                {featured.length
                  ? featured.map((item) => (
                      <Link
                        key={item.id}
                        href={`/portfolio/${encodeURIComponent(item.slug)}`}
                        className="journey-card"
                      >
                        {item.featuredImage ? (
                          <Box
                            component="img"
                            src={`/api/media/${item.featuredImage}/medium`}
                            alt=""
                            loading="lazy"
                          />
                        ) : (
                          <div className="journey-card-pattern" />
                        )}
                        <div>
                          <small>
                            {siteText(
                              editableCopy,
                              "594ec9778aeeb1fb",
                              "نمونه‌کار منتخب",
                            )}
                          </small>
                          <h3>{item.title}</h3>
                          {item.shortDescription && (
                            <p>{plainText(item.shortDescription)}</p>
                          )}
                          <span>
                            {siteText(
                              editableCopy,
                              "07a155defd6459be",
                              "مشاهده پروژه ↖",
                            )}
                          </span>
                        </div>
                      </Link>
                    ))
                  : [
                      siteText(editableCopy, "79c7cbd656fef4cc", "جعبه"),
                      siteText(
                        editableCopy,
                        "96699d0ea21faf71",
                        "بسته‌بندی استوانه‌ای",
                      ),
                      siteText(editableCopy, "61dbc66cf9fc1a0e", "پاکت"),
                    ].map((label) => (
                      <div className="journey-card" key={label}>
                        <div className="journey-card-pattern" />
                        <div>
                          <small>
                            {siteText(
                              editableCopy,
                              "6b2564fb1afeaf17",
                              "تصویرسازی مفهومی",
                            )}
                          </small>
                          <h3>{label}</h3>
                          <p>
                            {siteText(
                              editableCopy,
                              "470eb664c826b1f4",
                              "نمایی الهام‌گرفته از دنیای بسته‌بندی",
                            )}
                          </p>
                        </div>
                      </div>
                    ))}
              </div>
              <div className="journey-gallery-foot">
                <span>{homeText(settings.homeCopy, "galleryFooter")}</span>
                <Link href="/portfolio">
                  {homeText(settings.homeCopy, "galleryLink")} ↖
                </Link>
              </div>
            </div>
          </section>
          {hasVideo && (
            <section className="journey-extra journey-media" data-scene="media">
              <div className="journey-extra-inner">
                <span className="journey-overline">
                  {siteText(editableCopy, "876f72c18d4afcea", "تماشا کنید")}
                </span>
                <h2>{homeText(settings.homeCopy, "videoTitle")}</h2>
                <video
                  controls
                  preload="none"
                  playsInline
                  aria-label={homeText(settings.homeCopy, "videoTitle")}
                  src="/api/home-video"
                />
              </div>
            </section>
          )}
          {banners.length > 0 && (
            <section
              className="journey-extra"
              data-scene="banners"
              aria-label={siteText(
                editableCopy,
                "c468df6a1accb49d",
                "اطلاعیه‌ها و پیشنهادها",
              )}
            >
              <div className="journey-extra-inner">
                {banners.map((banner) => {
                  const link = safeBannerLink(banner.link);
                  return (
                    <article className="journey-banner" key={banner.id}>
                      {banner.image && (
                        <Box
                          component="img"
                          src={`/api/media/${banner.image}/large`}
                          alt=""
                          loading="lazy"
                        />
                      )}
                      <div>
                        <span className="journey-overline">
                          {siteText(
                            editableCopy,
                            "7589b29c9905eb26",
                            "نماد ایران",
                          )}
                        </span>
                        <h2>{banner.title}</h2>
                        {banner.body && <RichContent value={banner.body} />}
                        {link && (
                          <a
                            href={link}
                            {...(link.startsWith("https://")
                              ? { target: "_blank", rel: "noopener noreferrer" }
                              : {})}
                          >
                            {siteText(
                              editableCopy,
                              "be62f38f187a03be",
                              "بیشتر بدانید ↖",
                            )}{" "}
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
          {logos.length > 0 && (
            <section className="journey-extra" data-scene="partners">
              <div className="journey-extra-inner">
                <span className="journey-overline">
                  {homeText(settings.homeCopy, "partnersEyebrow")}
                </span>
                <h2>{homeText(settings.homeCopy, "partnersTitle")}</h2>
                <div className="partner-grid">
                  {logos.map((logo, index) => (
                    <div
                      className="partner-logo"
                      key={`${logo.image}-${index}`}
                    >
                      <Box
                        component="img"
                        src={`/api/media/${logo.image}/thumb`}
                        alt={logo.name}
                        loading="lazy"
                      />
                      <span>{logo.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}
          <HomeEnding />
        </PersianUnboxing>
      </main>
    </PublicShell>
  );
}
