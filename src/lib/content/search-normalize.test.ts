import { describe, expect, it } from "vitest";
import { normalizeSearch, searchTerms, searchTokens } from "./search-normalize";
describe("Persian search normalization", () => {
  it("normalizes Arabic and Persian letter variants, diacritics, digits and spacing", () => {
    expect(normalizeSearch("  كارتن\u200c يَک  ۱۲٣ ")).toBe("کارتن یک 123");
    expect(searchTerms("كارتن يک")).toEqual(["کارتن", "یک"]);
    expect(searchTokens("کارتن لمینتی")).toContain("کار");
  });
  it("rejects too short, too many and too long terms", () => {
    expect(searchTerms("ک")).toEqual([]);
    expect(searchTerms("ab ".repeat(7))).toEqual([]);
    expect(searchTerms("a".repeat(33))).toEqual([]);
    expect(searchTerms(" ")).toEqual([]);
  });
});
