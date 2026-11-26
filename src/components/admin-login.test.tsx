// @vitest-environment jsdom
import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { AdminLogin } from "./admin-login";

vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
afterEach(cleanup);

it("reveals and hides the entered password without changing it", () => {
  render(<AdminLogin />);
  const password = screen.getByLabelText(/^رمز عبور/) as HTMLInputElement;
  fireEvent.change(password, { target: { value: "my-password" } });
  expect(password.type).toBe("password");
  fireEvent.click(screen.getByRole("button", { name: "نمایش رمز عبور" }));
  expect(password.type).toBe("text");
  expect(password.value).toBe("my-password");
  fireEvent.click(screen.getByRole("button", { name: "پنهان کردن رمز عبور" }));
  expect(password.type).toBe("password");
  expect(password.value).toBe("my-password");
});
