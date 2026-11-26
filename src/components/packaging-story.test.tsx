import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFile } from "node:fs/promises";
import { PackagingStory } from "./packaging-story";
describe("packaging motion and fallbacks", () => {
  it("keeps the demo story readable and navigable without client-side code", () => {
    const html = renderToStaticMarkup(<PackagingStory />);
    expect(html).toContain("تصویرسازی مفهومی");
    expect(html).toContain("سطح مات");
    expect(html).toContain("سطح متالایز");
    expect(html).toContain('href="/consultation"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('id="pack-story-heading"');
  });
  it("ships static open state and disables decorative motion for reduced motion and coarse pointers", async () => {
    const css = await readFile(
      new URL("../app/globals.css", import.meta.url),
      "utf8",
    );
    expect(css).toMatch(/@supports\s*\(animation-timeline:\s*view\(\)\)/);
    expect(css).toMatch(/view-timeline-name:\s*--pack-story/);
    expect(css).toMatch(/animation-timeline:\s*--pack-story/);
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce/);
    expect(css).toMatch(/pointer:\s*coarse/);
    expect(css).toMatch(/\.pack-lid\s*\{[^}]*animation:\s*none/);
    expect(css).toMatch(/\.category-arrival\s*\{[^}]*animation:\s*none/);
  });
});
