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
import { ProductGallery } from "./product-gallery";

const images = [
  { id: "111111111111111111111111", alt: "بسته اول" },
  { id: "222222222222222222222222", alt: "بسته دوم" },
];
afterEach(cleanup);
describe("gallery enlargement", () => {
  it("opens, navigates with the keyboard, closes with Escape and restores focus", async () => {
    render(<ProductGallery images={images} />);
    const trigger = screen.getByRole("button", { name: "بزرگ‌نمایی تصویر" });
    trigger.focus();
    fireEvent.click(trigger);
    const dialog = await screen.findByRole("dialog", {
      name: "بزرگ‌نمایی تصاویر",
    });
    const close = within(dialog).getByRole("button", {
      name: "بستن بزرگ‌نمایی",
    });
    await waitFor(() => expect(document.activeElement).toBe(close));
    const image = within(dialog).getByAltText("بسته اول");
    expect(image.getAttribute("srcset")).toContain("/large 1920w");
    expect(image.getAttribute("srcset")).not.toContain("original");
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(within(dialog).getByAltText("بسته دوم")).toBeTruthy();
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(within(dialog).getByAltText("بسته اول")).toBeTruthy();
    fireEvent.keyDown(document.activeElement!, {
      key: "Escape",
      code: "Escape",
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  });
  it("zooms the selected product image and restores navigation on exit", async () => {
    render(<ProductGallery images={images} />);
    fireEvent.click(screen.getByRole("button", { name: "بزرگ‌نمایی تصویر" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: "نمای نزدیک جزئیات" }),
    );
    const closeView = within(dialog).getByLabelText(
      "نمای نزدیک؛ برای جابه‌جایی از پیمایش استفاده کنید",
    );
    expect(closeView.classList.contains("is-magnified")).toBe(true);
    expect(within(dialog).getByAltText("بسته اول").getAttribute("sizes")).toBe(
      "200vw",
    );
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(within(dialog).getByAltText("بسته اول")).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "نمای کامل" }));
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(within(dialog).getByAltText("بسته دوم")).toBeTruthy();
  });
  it("supports swipes, selection, and empty or single-image states", async () => {
    const { rerender } = render(<ProductGallery images={images} />);
    fireEvent.click(screen.getByRole("button", { name: "بزرگ‌نمایی تصویر" }));
    const dialog = await screen.findByRole("dialog");
    const stage = dialog.querySelector(".gallery-zoom-stage")!;
    fireEvent.touchStart(stage, { touches: [{ clientX: 240, clientY: 100 }] });
    fireEvent.touchEnd(stage, {
      changedTouches: [{ clientX: 100, clientY: 105 }],
    });
    expect(within(dialog).getByAltText("بسته دوم")).toBeTruthy();
    expect(
      (
        within(dialog).getByRole("button", {
          name: "تصویر بعدی",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    fireEvent.click(
      within(dialog).getByRole("button", { name: "بستن بزرگ‌نمایی" }),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    fireEvent.click(screen.getByRole("button", { name: "نمایش تصویر 1 از 2" }));
    expect(screen.getByAltText("بسته اول")).toBeTruthy();
    rerender(<ProductGallery images={[]} />);
    expect(screen.getByLabelText("تصویری ثبت نشده است")).toBeTruthy();
    rerender(<ProductGallery images={[{ ...images[0], alt: "" }]} />);
    expect(screen.getByAltText("تصویر بسته‌بندی")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "بزرگ‌نمایی تصویر" }));
    expect(
      (
        within(await screen.findByRole("dialog")).getByRole("button", {
          name: "تصویر بعدی",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
  });
});
