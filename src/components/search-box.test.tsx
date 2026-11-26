// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { SearchBox } from "./search-box";
const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  push.mockClear();
});
describe("search autocomplete", () => {
  it("supports keyboard selection, enter and escape", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          items: [
            {
              id: "1",
              title: "جعبه",
              slug: "box",
              type: "product",
              image: "abc",
            },
          ],
        }),
      }),
    );
    render(<SearchBox />);
    const input = screen.getByRole("combobox");
    expect(input.hasAttribute("aria-controls")).toBe(false);
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "جعبه" } });
    const option = await screen.findByRole("option");
    expect(option.querySelector("img")?.getAttribute("src")).toBe(
      "/api/media/abc/thumb",
    );
    expect(
      document.getElementById(input.getAttribute("aria-controls")!),
    ).toBeTruthy();
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(input.getAttribute("aria-activedescendant")).toBeTruthy();
    fireEvent.submit(input.closest("form")!);
    expect(push).toHaveBeenCalledWith("/products/box");
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: "Escape" });
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect(input.hasAttribute("aria-controls")).toBe(false);
  });
  it("does not show an old response after the query changes", async () => {
    let resolveOld!: (value: unknown) => void;
    const old = new Promise((resolve) => {
      resolveOld = resolve;
    });
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(() => old)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          items: [{ id: "2", title: "جدید", slug: "new", type: "service" }],
        }),
      });
    vi.stubGlobal("fetch", fetchMock);
    render(<SearchBox />);
    const input = screen.getByRole("combobox");
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "قدیمی" } });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    fireEvent.change(input, { target: { value: "جدید" } });
    await screen.findByText("جدید");
    await act(async () => {
      resolveOld({
        ok: true,
        json: async () => ({
          items: [{ id: "1", title: "قدیمی", slug: "old", type: "product" }],
        }),
      });
      await old;
    });
    expect(screen.queryByText("قدیمی")).toBeNull();
  });
});
