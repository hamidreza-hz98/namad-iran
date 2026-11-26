// @vitest-environment jsdom
import React from "react";
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { PublicCopyProvider, usePublicCopy } from "./public-copy-provider";
import { siteFormat, siteText } from "@/lib/content/site-copy";
function Sample() {
  const copy = usePublicCopy();
  return <p>{siteText(copy, "1234567890abcdef", "پیش‌فرض")}</p>;
}
it("uses the configured public text and safely falls back for empty values", () => {
  const result = render(
    <PublicCopyProvider copy={{ "1234567890abcdef": "<متن سفارشی>" }}>
      <Sample />
    </PublicCopyProvider>,
  );
  expect(screen.getByText("<متن سفارشی>").tagName).toBe("P");
  result.rerender(
    <PublicCopyProvider copy={{ "1234567890abcdef": " " }}>
      <Sample />
    </PublicCopyProvider>,
  );
  expect(screen.getByText("پیش‌فرض")).toBeTruthy();
});
it("substitutes only supplied placeholders", () => {
  expect(
    siteFormat({ a: "{current} از {total}: {unknown}" }, "a", "", {
      current: 2,
      total: 4,
    }),
  ).toBe("2 از 4: {unknown}");
});
