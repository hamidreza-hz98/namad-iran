// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { PublicFooter } from "./public-footer";

describe("public footer", () => {
  it("shows configured navigation and validated contact details", () => {
    render(
      <PublicFooter
        navigation={[
          { path: "/products", label: "محصولات" },
          { path: "/about", label: "درباره ما" },
        ]}
        footer={{ text: "متن واقعی فوتر" }}
        contact={{
          phone: "۰۲۱۱۲۳۴۵۶۷۸",
          email: "hello@example.com",
          address: "تهران، نشانی نمونه",
          hours: "شنبه تا چهارشنبه",
          mapUrl: "https://example.com/map",
          messengerUrl: "javascript:alert(1)",
          messengers: [
            { label: "پیام‌رسان", url: "https://example.com/chat" },
            { label: "لینک نامعتبر", url: "javascript:alert(1)" },
          ],
        }}
      />,
    );
    const footer = screen.getByRole("contentinfo");
    expect(within(footer).getByText("متن واقعی فوتر")).toBeTruthy();
    expect(
      within(footer)
        .getByRole("link", { name: "محصولات" })
        .getAttribute("href"),
    ).toBe("/products");
    expect(
      within(footer)
        .getByRole("link", { name: "درباره ما" })
        .getAttribute("href"),
    ).toBe("/about");
    expect(
      within(footer)
        .getByRole("link", { name: "۰۲۱۱۲۳۴۵۶۷۸" })
        .getAttribute("href"),
    ).toBe("tel:02112345678");
    expect(
      within(footer)
        .getByRole("link", { name: "hello@example.com" })
        .getAttribute("href"),
    ).toBe("mailto:hello@example.com");
    expect(
      within(footer)
        .getByRole("link", { name: "تهران، نشانی نمونه" })
        .getAttribute("href"),
    ).toBe("https://example.com/map");
    expect(within(footer).queryByText("لینک نامعتبر")).toBeNull();
    expect(within(footer).queryByRole("link", { name: "صنایع" })).toBeNull();
  });
});
