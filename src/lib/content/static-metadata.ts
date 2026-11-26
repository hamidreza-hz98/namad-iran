import { plainText } from "./rich-text";
import type { Metadata } from "next";
import { getPublicSettings } from "./settings-cache";
import { pageNames, type StaticPage } from "./settings-shared";
import { absolutePublicUrl } from "./seo";
export async function staticMetadata(page: StaticPage): Promise<Metadata> {
  const settings = await getPublicSettings();
  const seo = settings.staticSeo[page];
  const content =
    page === "home"
      ? settings.home
      : page === "about"
        ? settings.about
        : page === "contact"
          ? settings.contact
          : undefined;
  const title =
    seo.title ||
    (content?.title
      ? `${content.title} | نماد ایران`
      : `${pageNames[page]} | نماد ایران`);
  const description =
    seo.description ||
    plainText(content?.description || "").slice(0, 320) ||
    `آشنایی با ${pageNames[page]} نماد ایران.`;
  const image = seo.shareImage
    ? absolutePublicUrl(`/api/media/${seo.shareImage}/large`)
    : undefined;
  const url = absolutePublicUrl(page === "home" ? "/" : `/${page}`);
  return {
    title,
    description,
    ...(["consultation", "inquiry", "search"].includes(page)
      ? { robots: { index: false, follow: page === "search" } }
      : {}),
    ...(url ? { alternates: { canonical: url } } : {}),
    openGraph: {
      title,
      description,
      ...(url ? { url } : {}),
      ...(image ? { images: [image] } : {}),
    },
  };
}
