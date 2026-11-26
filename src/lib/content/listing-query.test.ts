import { describe, expect, it } from "vitest";
import { listingHref, parseListing } from "./listing-query";
describe("filter URL parsing", () => {
  it("preserves valid filters and sort in shareable pagination links", () => {
    const query = parseListing("products", {
      industry: "غذایی",
      packaging: "hard-box",
      sort: "newest",
      page: "2",
    });
    expect(query.invalid).toBe(false);
    expect(query.page).toBe(2);
    expect(listingHref("products", query, 3)).toBe(
      "/products?industry=%D8%BA%D8%B0%D8%A7%DB%8C%DB%8C&packaging=hard-box&sort=newest&page=3",
    );
    expect(listingHref("products", query, 1)).not.toContain("page=");
  });
  it("rejects duplicated, unknown, malformed, and unsupported parameters without throwing", () => {
    for (const params of [
      { page: "0" },
      { page: "101" },
      { page: ["1", "2"] },
      { sort: "evil" },
      { material: "a.$" },
      { industry: ["a", "b"] },
      { unknown: "x" },
    ])
      expect(parseListing("products", params).invalid).toBe(true);
    expect(parseListing("portfolio", { application: "food" }).invalid).toBe(
      true,
    );
    expect(parseListing("products", {}).sort).toBe("order");
  });
});
