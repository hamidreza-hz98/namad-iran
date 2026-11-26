// @vitest-environment jsdom
import React from "react";
import { renderToString } from "react-dom/server";
import { hydrateRoot, type Root } from "react-dom/client";
import { act, fireEvent, waitFor, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { InboundForm } from "./inbound-form";

let root: Root | undefined;
afterEach(async () => {
  if (root) await act(async () => root?.unmount());
  root = undefined;
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});
it("submits values entered before hydration, even after another field changes", async () => {
  const fetchMock = vi.fn(async (_url: string, _options: RequestInit) => ({
    ok: true,
    json: async () => ({}),
  }));
  vi.stubGlobal("fetch", fetchMock);
  const container = document.createElement("div");
  document.body.appendChild(container);
  container.innerHTML = renderToString(<InboundForm type="contact" />);
  expect(
    (
      within(container).getByRole("button", {
        name: "ارسال پیام",
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(true);
  const form = container.querySelector("form")!;
  const name = within(form).getByRole("textbox", {
    name: /نام و نام خانوادگی/,
  }) as HTMLInputElement;
  const contact = within(form).getByRole("textbox", {
    name: /شماره تلفن یا ایمیل/,
  }) as HTMLInputElement;
  const body = within(form).getByRole("textbox", {
    name: /پیام شما/,
  }) as HTMLTextAreaElement;
  name.value = "کاربر آزمایشی";
  contact.value = "early@example.invalid";
  body.value = "متن واردشده پیش از آماده‌شدن فرم";
  await act(async () => {
    root = hydrateRoot(container, <InboundForm type="contact" />);
  });
  fireEvent.change(contact, { target: { value: "updated@example.invalid" } });
  expect(name.value).toBe("کاربر آزمایشی");
  fireEvent.submit(form);
  await waitFor(() => expect(fetchMock).toHaveBeenCalled());
  const options = fetchMock.mock.calls[0][1] as RequestInit;
  expect(JSON.parse(String(options.body))).toMatchObject({
    name: "کاربر آزمایشی",
    contact: "updated@example.invalid",
    body: "متن واردشده پیش از آماده‌شدن فرم",
  });
});
