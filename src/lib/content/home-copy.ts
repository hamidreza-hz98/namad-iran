export const homeCopyFields = {
  videoTitle: ["عنوان ویدئوی معرفی", "ویدئوی معرفی"],
  heroEyebrow: ["معرفی بالای عنوان", "نماد ایران · چاپ و بسته‌بندی"],
  productsButton: ["دکمه محصولات", "کشف محصولات"],
  consultationButton: ["دکمه مشاوره", "گفت‌وگو درباره پروژه"],
  galleryEyebrow: ["معرفی گالری", "نگاهی نزدیک‌تر"],
  galleryTitle: ["عنوان گالری", "گالری بسته‌بندی"],
  galleryHint: ["راهنمای گالری", "برای دیدن بیشتر، گالری را ورق بزنید"],
  galleryFooter: ["متن زیر گالری", "طراحی، متریال و جزئیات ساخت"],
  galleryLink: ["پیوند نمونه‌کارها", "همه نمونه‌کارها"],
  storyEyebrow: ["معرفی داستان", "از بیرون تا درون"],
  storyTitle: ["عنوان داستان", "هر جزئیات،"],
  storyTitleAccent: ["ادامه عنوان داستان", "روایتی از برند"],
  storyDescription: [
    "توضیح داستان",
    "از اولین نگاه تا لحظه بازشدن، فرم و جزئیات بسته‌بندی در کنار هم تجربه‌ای به‌یادماندنی می‌سازند.",
  ],
  storyLink: ["دکمه داستان", "درباره ایده خود با ما گفت‌وگو کنید"],
  materialEyebrow: ["معرفی متریال", "بافت و بازتاب"],
  materialTitle: ["عنوان متریال", "دو نگاه به سطح بسته‌بندی"],
  materialDescription: [
    "توضیح متریال",
    "نمونه‌های مفهومی از حس سطوح مات و متالایز",
  ],
  aboutEyebrow: ["معرفی درباره ما", "نگاه ما به بسته‌بندی"],
  projectsEyebrow: ["معرفی نمونه‌کارها", "گزیده پروژه‌ها"],
  projectsTitle: ["عنوان نمونه‌کارها", "نمونه‌کارهای منتخب"],
  partnersEyebrow: ["معرفی همکاران", "در کنار هم"],
  partnersTitle: ["عنوان همکاران", "مشتریان و همکاران"],
} as const;
export type HomeCopyKey = keyof typeof homeCopyFields;
export type HomeCopy = Partial<Record<HomeCopyKey, string>>;
export function homeText(copy: HomeCopy, key: HomeCopyKey): string {
  return copy[key]?.trim() || homeCopyFields[key][1];
}
