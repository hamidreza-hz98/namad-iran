// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { defaultSettings } from "@/lib/content/settings";
import { SettingsManager } from "./settings-manager";

vi.mock("./home-video-manager", () => ({
  HomeVideoManager: () => <div>مدیریت ویدئو</div>,
}));
vi.mock("./site-copy-manager", () => ({
  SiteCopyManager: () => <div>متن ثابت سایت</div>,
}));
vi.mock("./media-picker", () => ({ MediaPicker: () => <div>رسانه</div> }));
vi.mock("./rich-text-editor", () => ({
  RichTextField: ({
    label,
    value,
    onChange,
  }: {
    label: string;
    value: string;
    onChange: React.ChangeEventHandler<HTMLTextAreaElement>;
  }) => (
    <label>
      {label}
      <textarea value={value} onChange={onChange} />
    </label>
  ),
}));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
it("keeps FAQ edits across collapsed sections and submits them with other changes", async () => {
  const initial = defaultSettings();
  initial.faqs = [
    { question: "پرسش اول", answer: "پاسخ اول", active: true, order: 0 },
    { question: "پرسش دوم", answer: "پاسخ دوم", active: true, order: 1 },
  ];
  const fetchMock = vi.fn(async (_url: string, options?: RequestInit) => ({
    ok: true,
    json: async () =>
      options?.method === "PUT" ? JSON.parse(String(options.body)) : initial,
  }));
  vi.stubGlobal("fetch", fetchMock);
  render(<SettingsManager />);
  const faqSection = await screen.findByRole("button", {
    name: "سوالات متداول",
  });
  expect(faqSection.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(faqSection);
  const faq = screen.getByRole("button", { name: "پرسش اول" });
  expect(faq.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(faq);
  fireEvent.change(screen.getByRole("textbox", { name: "پرسش" }), {
    target: { value: "پرسش ویرایش‌شده" },
  });
  fireEvent.click(faqSection);
  fireEvent.click(screen.getByRole("button", { name: "تماس و ارتباطات" }));
  fireEvent.change(screen.getByRole("textbox", { name: "عنوان صفحه تماس" }), {
    target: { value: "تماس آزمایشی" },
  });
  fireEvent.click(screen.getByRole("button", { name: "ذخیره تنظیمات" }));
  await waitFor(() =>
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/admin/settings",
      expect.objectContaining({ method: "PUT" }),
    ),
  );
  const request = fetchMock.mock.calls.find(
    ([, options]) => options?.method === "PUT",
  )?.[1];
  const payload = JSON.parse(String(request?.body));
  expect(payload.faqs[0].question).toBe("پرسش ویرایش‌شده");
  expect(payload.contact.title).toBe("تماس آزمایشی");
  expect(await screen.findByText("تنظیمات ذخیره شد.")).toBeTruthy();
  fireEvent.click(faqSection);
  expect(
    within(screen.getByRole("button", { name: "پرسش ویرایش‌شده" })).getByText(
      "پرسش ویرایش‌شده",
    ),
  ).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "افزودن پرسش" }));
  expect(
    screen
      .getByRole("button", { name: "پرسش جدید 3" })
      .getAttribute("aria-expanded"),
  ).toBe("true");
});
