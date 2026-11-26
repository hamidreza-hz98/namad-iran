// @vitest-environment jsdom
import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { AdminListFiltersForm } from "./admin-list-filters";

afterEach(cleanup);
it("applies the title and selected status together and clears both", () => {
  const apply = vi.fn();
  render(<AdminListFiltersForm onApply={apply} />);
  fireEvent.change(screen.getByRole("textbox", { name: "جست‌وجوی عنوان" }), {
    target: { value: " جعبه " },
  });
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "وضعیت" }));
  fireEvent.click(screen.getByRole("option", { name: "پیش‌نویس" }));
  fireEvent.click(screen.getByRole("button", { name: "اعمال فیلتر" }));
  expect(apply).toHaveBeenLastCalledWith({ title: "جعبه", status: "draft" });
  fireEvent.click(screen.getByRole("button", { name: "پاک کردن فیلتر" }));
  expect(apply).toHaveBeenLastCalledWith({ title: "", status: "" });
  expect(
    (
      screen.getByRole("textbox", {
        name: "جست‌وجوی عنوان",
      }) as HTMLInputElement
    ).value,
  ).toBe("");
});
