// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { RichTextField } from "./rich-text-editor";

describe("rich text field", () => {
  it("loads existing plain text and writes marked rich content after editing", async () => {
    const onChange = vi.fn();
    render(
      <RichTextField label="توضیح" value="متن قدیمی" onChange={onChange} />,
    );
    const textbox = await screen.findByRole("textbox", { name: "توضیح" });
    const bold = screen.getByRole("button", { name: "درشت" });
    expect(bold.querySelector("svg")).not.toBeNull();
    expect(bold.getAttribute("title")).toBe("درشت");
    expect(bold.getAttribute("aria-pressed")).toBe("false");
    expect(textbox.textContent).toContain("متن قدیمی");
    fireEvent.focus(textbox);
    fireEvent.input(textbox, { target: { innerHTML: "متن جدید" } });
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    expect(onChange.mock.calls.at(-1)?.[0].target.value).toContain("@rich:v1:");
  });
});
