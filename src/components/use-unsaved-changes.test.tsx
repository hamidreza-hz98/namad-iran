// @vitest-environment jsdom
import React, { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useUnsavedChanges } from "./use-unsaved-changes";

function Example() {
  const [value, setValue] = useState("original");
  const guard = useUnsavedChanges(value);
  return (
    <>
      <button onClick={() => guard.reset(value)}>baseline</button>
      <input
        aria-label="value"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      <a href="/admin/products">leave</a>
      <button onClick={() => guard.reset(value)}>save</button>
    </>
  );
}
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
it("guards changed values, clears when reverted or saved, and permits confirmed navigation", () => {
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  render(<Example />);
  fireEvent.click(screen.getByText("baseline"));
  const link = screen.getByText("leave");
  const click = () => {
    const event = new MouseEvent("click", {
      bubbles: true,
      cancelable: true,
      button: 0,
    });
    link.dispatchEvent(event);
    return event.defaultPrevented;
  };
  fireEvent.change(screen.getByLabelText("value"), {
    target: { value: "changed" },
  });
  expect(click()).toBe(true);
  const unload = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(unload);
  expect(unload.defaultPrevented).toBe(true);
  expect(
    window.dispatchEvent(new Event("admin:before-leave", { cancelable: true })),
  ).toBe(false);
  confirm.mockReturnValue(true);
  expect(click()).toBe(false);
  fireEvent.change(screen.getByLabelText("value"), {
    target: { value: "original" },
  });
  confirm.mockClear();
  expect(click()).toBe(false);
  expect(confirm).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("value"), {
    target: { value: "saved" },
  });
  fireEvent.click(screen.getByText("save"));
  expect(click()).toBe(false);
  expect(confirm).not.toHaveBeenCalled();
});
