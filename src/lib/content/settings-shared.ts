export const pageNames = {
  home: "صفحه اصلی",
  about: "درباره ما",
  contact: "تماس با ما",
  faq: "سوالات متداول",
  categories: "دسته‌بندی‌ها",
  products: "محصولات",
  portfolio: "نمونه‌کارها",
  services: "خدمات",
  industries: "صنایع",
  consultation: "درخواست مشاوره",
  inquiry: "درخواست استعلام",
  search: "جست‌وجو",
} as const;
export type StaticPage = keyof typeof pageNames;
export const defaultNav = [
  ["/", "خانه"],
  ["/categories", "دسته‌بندی‌ها"],
  ["/products", "محصولات"],
  ["/services", "خدمات"],
  ["/industries", "صنایع"],
  ["/portfolio", "نمونه‌کارها"],
  ["/about", "درباره ما"],
  ["/contact", "تماس با ما"],
  ["/faq", "سوالات متداول"],
].map(([path, label], order) => ({ path, label, active: true, order }));
