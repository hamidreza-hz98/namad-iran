// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { PublicShellClient } from "./shells-client";
import { AdminPanel } from "./admin-panel";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/admin",
}));
afterEach(cleanup);
describe("navigation dialogs", () => {
  it("opens the image menu and returns focus on Escape", async () => {
    render(
      <PublicShellClient
        settings={{
          navigation: [
            { path: "/products", label: "محصولات", active: true, order: 0 },
          ],
          footer: { text: "" },
          contact: { phone: "", messengerUrl: "", messengers: [] },
        }}
        megaMenus={{
          "/products": [
            { title: "جعبه نمونه", href: "/products/box", image: "abc" },
          ],
        }}
      >
        <main id="main-content" />
      </PublicShellClient>,
    );
    const trigger = screen.getByLabelText("نمایش زیرمنوی محصولات");
    trigger.closest("nav")!.style.display = "flex";
    fireEvent.click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    const panel = document.getElementById("mega-panel-products")!;
    expect(
      within(panel)
        .getByRole("link", { name: "جعبه نمونه" })
        .getAttribute("href"),
    ).toBe("/products/box");
    expect(panel.querySelector("img")?.getAttribute("src")).toBe(
      "/api/media/abc/thumb",
    );
    fireEvent.keyDown(trigger, { key: "Escape" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(trigger);
  });
  it("labels the public menu and restores focus on escape", async () => {
    render(
      <PublicShellClient
        settings={{
          navigation: [],
          footer: { text: "" },
          contact: { phone: "", messengerUrl: "", messengers: [] },
        }}
      >
        <main id="main-content" />
      </PublicShellClient>,
    );
    const trigger = screen.getByRole("button", { name: "باز کردن منو" });
    expect(trigger.hasAttribute("aria-controls")).toBe(false);
    trigger.focus();
    fireEvent.click(trigger);
    const dialog = await screen.findByRole("dialog", { name: "منوی اصلی" });
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(trigger.getAttribute("aria-controls")).toBe("mobile-navigation");
    fireEvent.keyDown(
      within(dialog).getByRole("button", { name: "بستن منو" }),
      { key: "Escape", code: "Escape" },
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  });
  it("exposes the administrator menu as a named modal dialog", async () => {
    render(<AdminPanel username="admin" />);
    fireEvent.click(screen.getByLabelText("باز کردن منوی مدیریت"));
    const dialog = await screen.findByRole("dialog", { name: "منوی مدیریت" });
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(
      within(dialog).getByRole("button", { name: "بستن منوی مدیریت" }),
    ).toBeTruthy();
  });
});
