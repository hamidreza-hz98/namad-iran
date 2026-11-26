import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { EmptyState, ErrorState, LoadingState } from "./ui";

describe("feedback states", () => {
  it("renders descriptive empty and loading states", () => {
    expect(
      renderToStaticMarkup(
        <EmptyState title="بدون نتیجه" description="دوباره جست‌وجو کنید" />,
      ),
    ).toContain("بدون نتیجه");
    expect(renderToStaticMarkup(<LoadingState />)).toContain('role="status"');
  });
  it("announces errors and provides a retry control", () => {
    const html = renderToStaticMarkup(<ErrorState onRetry={() => {}} />);
    expect(html).toContain('role="alert"');
    expect(html).toContain("تلاش دوباره");
  });
});
