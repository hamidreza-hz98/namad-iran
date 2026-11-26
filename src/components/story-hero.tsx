import type { ReactNode } from "react";

type StoryScene =
  | "shirin-farhad"
  | "leyli-majnun"
  | "thousand-nights"
  | "birds"
  | "seven-pavilions";
const captions: Record<StoryScene, string> = {
  "shirin-farhad": "برداشت آزاد از شیرین و فرهاد",
  "leyli-majnun": "برداشت آزاد از لیلی و مجنون",
  "thousand-nights": "برداشت آزاد از هزار و یک شب",
  birds: "برداشت آزاد از منطق‌الطیر",
  "seven-pavilions": "برداشت آزاد از هفت‌پیکر",
};
export function StoryHero({
  scene,
  children,
}: {
  scene: StoryScene;
  children: ReactNode;
}) {
  return (
    <section className="story-hero" data-story={scene}>
      <div className="story-hero-copy">
        {children}
        <span className="story-hero-caption">
          ✦ روایت ادبی · {captions[scene]}
        </span>
      </div>
      <div className="story-hero-art" aria-hidden="true" />
    </section>
  );
}
