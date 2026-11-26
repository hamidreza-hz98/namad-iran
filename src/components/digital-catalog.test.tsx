// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import {
  CatalogLauncher,
  DirectCatalog,
  type CatalogData,
} from "./digital-catalog";
const item: CatalogData = {
  title: "جعبه ویژه",
  description: "توضیح کوتاه",
  images: [
    { id: "111111111111111111111111", alt: "تصویر اول" },
    { id: "222222222222222222222222", alt: "تصویر دوم" },
  ],
  color: "#456789",
  material: "metallic",
  detailHref: "/products/box",
  catalogHref: "/products/box/catalog",
};
afterEach(cleanup);
describe("digital catalog", () => {
  it("opens with focus, supports keyboard navigation, escape and restores focus", async () => {
    render(<CatalogLauncher item={item} />);
    const trigger = screen.getByRole("button", { name: "کاتالوگ دیجیتال" });
    trigger.focus();
    fireEvent.click(trigger);
    const dialog = await screen.findByRole("dialog", {
      name: "کاتالوگ دیجیتال جعبه ویژه",
    });
    const close = within(dialog).getByRole("button", { name: /بستن کاتالوگ/ });
    await waitFor(() => expect(document.activeElement).toBe(close));
    expect(within(dialog).getByAltText("تصویر اول")).toBeTruthy();
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(within(dialog).getByAltText("تصویر دوم")).toBeTruthy();
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(within(dialog).getByAltText("تصویر اول")).toBeTruthy();
    fireEvent.keyDown(document.activeElement!, {
      key: "Escape",
      code: "Escape",
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  });
  it("supports touch movement, empty and single-image content", () => {
    const { container, rerender } = render(<DirectCatalog item={item} />);
    const stage = container.querySelector(".catalog-stage")!;
    fireEvent.touchStart(stage, { touches: [{ clientX: 240, clientY: 100 }] });
    fireEvent.touchEnd(stage, {
      changedTouches: [{ clientX: 100, clientY: 105 }],
    });
    expect(screen.getByAltText("تصویر دوم")).toBeTruthy();
    rerender(<DirectCatalog item={{ ...item, images: [] }} />);
    expect(
      screen.getByText("هنوز تصویری برای نمایش ثبت نشده است."),
    ).toBeTruthy();
    rerender(
      <DirectCatalog item={{ ...item, images: item.images.slice(0, 1) }} />,
    );
    expect(
      (screen.getByRole("button", { name: "تصویر بعدی" }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    expect(screen.getByAltText("تصویر اول")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /بستن کاتالوگ/ }).getAttribute("href"),
    ).toBe("/products/box#digital-catalog");
  });
});
