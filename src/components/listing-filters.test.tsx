import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ListingFilters } from "./listing-filters";
import { parseListing } from "@/lib/content/listing-query";
describe("listing filter form", () => {
  it("renders shareable GET controls, selected values and a reset link", () => {
    const html = renderToStaticMarkup(
      <ListingFilters
        type="products"
        query={parseListing("products", {
          industry: "food",
          sort: "newest",
          page: "3",
        })}
        choices={{ industry: [{ slug: "food", title: "غذایی" }] }}
      />,
    );
    expect(html).toContain('method="get"');
    expect(html).toContain('action="/products"');
    expect(html).toContain('value="food" selected=""');
    expect(html).toContain('value="newest" selected=""');
    expect(html).toContain('href="/products"');
    expect(html).not.toContain('name="page"');
  });
});
