import { afterEach, describe, expect, it, vi } from "vitest";
import { absolutePublicUrl, contentMetadata } from "./seo";

afterEach(() => vi.unstubAllEnvs());
describe("public SEO", () => {
  it("uses plain text from rich descriptions in metadata", () => {
    const metadata = contentMetadata(
      {
        title: "جعبه",
        slug: "box",
        seo: {},
        shortDescription: "@rich:v1:<p>چاپ <strong>بسته‌بندی</strong></p>",
      },
      "products",
    );
    expect(metadata.description).toBe("چاپ بسته‌بندی");
  });
  it("uses the configured origin, encoded slug, editorial fallback and selected image", () => {
    vi.stubEnv("APP_ORIGIN", "https://example.test");
    const metadata = contentMetadata(
      {
        title: "جعبه",
        slug: "جعبه",
        seo: {},
        shortDescription: "توضیح واقعی",
        featuredImage: "abc",
      },
      "products",
    );
    expect(metadata.title).toBe("جعبه | نماد ایران");
    expect(metadata.description).toBe("توضیح واقعی");
    expect(metadata.alternates?.canonical).toBe(
      "https://example.test/products/%D8%AC%D8%B9%D8%A8%D9%87",
    );
    expect(metadata.openGraph).toMatchObject({
      images: ["https://example.test/api/media/abc/large"],
    });
  });
  it("honors explicit SEO and refuses invalid origins", () => {
    vi.stubEnv("APP_ORIGIN", "https://example.test/path");
    const metadata = contentMetadata(
      {
        title: "جعبه",
        slug: "box",
        seo: { title: "عنوان", description: "شرح", shareImage: "one" },
        featuredImage: "two",
      },
      "products",
    );
    expect(metadata.title).toBe("عنوان");
    expect(metadata.description).toBe("شرح");
    expect(metadata.alternates).toBeUndefined();
    expect(absolutePublicUrl("/sitemap.xml")).toBeUndefined();
  });
});
