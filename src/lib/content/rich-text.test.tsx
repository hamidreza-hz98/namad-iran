import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { RichContent } from "@/components/rich-content";
import { editorContent, RICH_PREFIX } from "./rich-format";
import { plainText, richHtml } from "./rich-text";
import { searchTokens } from "./search-normalize";

describe("rich content", () => {
  it("preserves old plain text as text, including literal markup and newlines", () => {
    const value = "متن <نمونه>\nخط دوم";
    expect(editorContent(value)).toContain("&lt;نمونه&gt;<br>");
    expect(plainText(value)).toBe(value);
    expect(renderToStaticMarkup(<RichContent value={value} />)).toContain(
      "&lt;نمونه&gt;",
    );
  });
  it("renders supported formatting and strips unsafe markup and links", () => {
    const value =
      RICH_PREFIX +
      '<p>سلام <strong>دنیا</strong><script>alert(1)</script><a href="javascript:alert(1)" onclick="alert(1)">پیوند</a></p>';
    const html = richHtml(value);
    expect(html).toContain("<strong>دنیا</strong>");
    expect(html).not.toMatch(/script|javascript|onclick|alert/);
    expect(renderToStaticMarkup(<RichContent value={value} />)).toContain(
      "<strong>دنیا</strong>",
    );
    expect(plainText(value)).toBe("سلام دنیاپیوند");
  });
  it("produces human-readable text and search tokens without markup", () => {
    const value = RICH_PREFIX + "<p>چاپ &amp; بسته‌بندی</p><p>کاغذ</p>";
    expect(plainText(value)).toBe("چاپ & بسته‌بندی کاغذ");
    expect(searchTokens(value)).toContain("بسته");
    expect(searchTokens(value)).not.toContain("rich");
  });
});
