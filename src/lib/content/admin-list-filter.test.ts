import { describe, expect, it } from "vitest";
import { adminListFilter, parseAdminListFilters } from "./admin-list-filter";

describe("admin list filters", () => {
  it("accepts trimmed title and status and escapes regular expression characters", () => {
    const filters = parseAdminListFilters(
      new URLSearchParams({ title: "  جعبه (A)+  ", status: "draft" }),
    );
    expect(filters).toEqual({ title: "جعبه (A)+", status: "draft" });
    expect(adminListFilter(filters!)).toEqual({
      title: { $regex: "جعبه \\(A\\)\\+", $options: "i" },
      status: "draft",
    });
  });
  it("rejects invalid, duplicated and oversized filters", () => {
    for (const query of [
      "status=bad",
      "status=draft&status=published",
      "title=a&title=b",
      `title=${"a".repeat(121)}`,
    ])
      expect(parseAdminListFilters(new URLSearchParams(query))).toBeNull();
  });
});
