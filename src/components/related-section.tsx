import { plainText } from "@/lib/content/rich-text";
import { siteText } from "@/lib/content/site-copy";
import { getPublicSettings } from "@/lib/content/settings-cache";
import Link from "next/link";
import { Box, Typography } from "@mui/material";
import type { RelatedCard } from "@/lib/content/relationships";
export async function RelatedSection({
  title,
  items,
  base,
}: {
  title: string;
  items: RelatedCard[];
  base: "products" | "portfolio" | "services";
}) {
  if (!items.length) return null;
  const editableCopy = (await getPublicSettings()).siteCopy;
  return (
    <section className="related-section" aria-label={title}>
      <Typography className="eyebrow">
        {siteText(editableCopy, "021c9531a153dc6c", "بیشتر ببینید")}
      </Typography>
      <Typography
        component="h2"
        variant="h4"
        sx={{ fontWeight: 700, mt: 1, mb: 3 }}
      >
        {title}
      </Typography>
      <div className="category-grid">
        {items.map((item) => (
          <Link
            key={item.id}
            className="category-card"
            href={`/${base}/${encodeURIComponent(item.slug)}`}
          >
            {item.image ? (
              <Box
                component="img"
                src={`/api/media/${item.image}/medium`}
                srcSet={`/api/media/${item.image}/thumb 360w, /api/media/${item.image}/medium 960w`}
                sizes="(max-width: 480px) 100vw, (max-width: 899px) 50vw, 25vw"
                alt=""
                loading="lazy"
              />
            ) : (
              <div className="category-placeholder" aria-hidden="true">
                ◇
              </div>
            )}
            <div className="category-card-content">
              <Typography component="h3" variant="h6" sx={{ fontWeight: 700 }}>
                {item.title}
              </Typography>
              {item.shortDescription && (
                <Typography
                  color="text.secondary"
                  className="category-description"
                >
                  {plainText(item.shortDescription)}
                </Typography>
              )}
              <span className="category-link">
                {siteText(editableCopy, "b90f9dc0dfb4ce5c", "مشاهده جزئیات")}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
