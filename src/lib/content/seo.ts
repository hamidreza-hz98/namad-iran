import { plainText } from "./rich-text";
import type { Metadata } from "next";

// Never infer a canonical host from an untrusted request header.
export function publicOrigin(): string | undefined {
  const value = process.env.APP_ORIGIN;
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (url.origin !== value || !["http:", "https:"].includes(url.protocol))
      return undefined;
    if (process.env.NODE_ENV === "production" && url.protocol !== "https:")
      return undefined;
    return url.origin;
  } catch {
    return undefined;
  }
}

export function absolutePublicUrl(path: string): string | undefined {
  const origin = publicOrigin();
  return origin ? new URL(path, origin).toString() : undefined;
}

export function contentMetadata(
  item: {
    title: string;
    slug: string;
    seo: { title?: string; description?: string; shareImage?: string };
    shortDescription?: string;
    description?: string;
    featuredImage?: string;
    image?: string;
  },
  section: string,
): Metadata {
  const title = item.seo.title?.trim() || `${item.title} | نماد ایران`;
  const description =
    item.seo.description?.trim() ||
    plainText(item.shortDescription || "")
      .trim()
      .slice(0, 320) ||
    plainText(item.description || "")
      .trim()
      .slice(0, 320) ||
    `آشنایی با ${item.title} در نماد ایران.`;
  const url = absolutePublicUrl(`/${section}/${encodeURIComponent(item.slug)}`);
  const imageId = item.seo.shareImage || item.featuredImage || item.image;
  const image = imageId
    ? absolutePublicUrl(`/api/media/${imageId}/large`)
    : undefined;
  return {
    title,
    description,
    ...(url ? { alternates: { canonical: url } } : {}),
    openGraph: {
      title,
      description,
      ...(url ? { url } : {}),
      ...(image ? { images: [image] } : {}),
    },
  };
}
