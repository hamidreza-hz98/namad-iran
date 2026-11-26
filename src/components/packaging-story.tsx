import Link from "next/link";
import { RichContent } from "./rich-content";
import { Typography } from "@mui/material";
import { homeText, type HomeCopy } from "@/lib/content/home-copy";
export function PackagingStory({ copy = {} }: { copy?: HomeCopy }) {
  return (
    <section className="pack-story" aria-labelledby="pack-story-heading">
      <div className="pack-story-text">
        <Typography className="eyebrow">
          {homeText(copy, "storyEyebrow")}
        </Typography>
        <Typography
          component="h2"
          id="pack-story-heading"
          className="pack-story-heading"
        >
          {homeText(copy, "storyTitle")}
          <br />
          <span>{homeText(copy, "storyTitleAccent")}</span>
        </Typography>
        <Typography
          component="div"
          color="text.secondary"
          className="pack-story-intro"
        >
          <RichContent value={homeText(copy, "storyDescription")} />
        </Typography>
        <Typography variant="body2" className="pack-story-demo">
          تصویرسازی مفهومی · نمونه نمایشی
        </Typography>
        <Link className="pack-story-link" href="/consultation">
          {homeText(copy, "storyLink")}
        </Link>
      </div>
      <div className="pack-story-stage" aria-hidden="true">
        <div className="pack-story-halo" />
        <div className="pack-object">
          <div className="pack-object-shadow" />
          <div className="pack-lid">
            <span>نماد ایران</span>
          </div>
          <div className="pack-base">
            <div className="pack-inside">
              <span>جزئیات</span>
            </div>
            <div className="pack-front">
              <span>PRINT &amp; PACKAGING</span>
            </div>
          </div>
        </div>
        <div className="pack-stage-caption">
          <span>لحظه گشودن</span>
          <strong>تجربه‌ای از جنس جزئیات</strong>
        </div>
      </div>
      <div className="material-study" aria-label="تصویرسازی نمونه متریال">
        <div className="material-study-copy">
          <Typography className="eyebrow">
            {homeText(copy, "materialEyebrow")}
          </Typography>
          <Typography component="h3" variant="h5" sx={{ fontWeight: 700 }}>
            {homeText(copy, "materialTitle")}
          </Typography>
          <Typography color="text.secondary">
            {homeText(copy, "materialDescription")}
          </Typography>
        </div>
        <div className="material-study-cards">
          <div className="material-card material-card-matte">
            <div className="material-card-reflection" aria-hidden="true" />
            <span>سطح مات</span>
            <small>تصویرسازی مفهومی</small>
          </div>
          <div className="material-card material-card-metallic">
            <div className="material-card-reflection" aria-hidden="true" />
            <span>سطح متالایز</span>
            <small>تصویرسازی مفهومی</small>
          </div>
        </div>
      </div>
    </section>
  );
}
