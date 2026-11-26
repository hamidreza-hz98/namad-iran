// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { FaqItem } from "./faq-item";

describe("FAQ item", () => {
  it("toggles an accessible answer and prevents interaction when closed", () => {
    render(
      <FaqItem question="پرسش نمونه">
        <a href="/contact">پاسخ</a>
      </FaqItem>,
    );
    const button = screen.getByRole("button", { name: "پرسش نمونه" });
    const answer = document.getElementById(
      button.getAttribute("aria-controls")!,
    )!;
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(answer.hasAttribute("inert")).toBe(true);
    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(answer.hasAttribute("inert")).toBe(false);
    expect(screen.getByRole("link", { name: "پاسخ" })).toBeTruthy();
    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(answer.hasAttribute("inert")).toBe(true);
  });
});
