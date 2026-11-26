// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ListingFilters } from "./listing-filters";
import { parseListing } from "@/lib/content/listing-query";
afterEach(cleanup);
describe("filter navigation state", () => {
  it("restores select state when the URL query changes and resets page on submission", () => {
    const choices = {
      industry: [
        { slug: "food", title: "غذایی" },
        { slug: "beauty", title: "آرایشی" },
      ],
    };
    const { rerender } = render(
      <ListingFilters
        type="products"
        query={parseListing("products", {
          industry: "food",
          sort: "newest",
          page: "2",
        })}
        choices={choices}
      />,
    );
    const industry = screen.getByLabelText("صنعت") as HTMLSelectElement;
    expect(industry.value).toBe("food");
    fireEvent.change(industry, { target: { value: "beauty" } });
    expect(industry.value).toBe("beauty");
    rerender(
      <ListingFilters
        type="products"
        query={parseListing("products", {
          industry: "beauty",
          sort: "featured",
        })}
        choices={choices}
      />,
    );
    expect((screen.getByLabelText("صنعت") as HTMLSelectElement).value).toBe(
      "beauty",
    );
    rerender(
      <ListingFilters
        type="products"
        query={parseListing("products", {
          industry: "food",
          sort: "newest",
          page: "2",
        })}
        choices={choices}
      />,
    );
    expect((screen.getByLabelText("صنعت") as HTMLSelectElement).value).toBe(
      "food",
    );
    expect(document.querySelector('input[name="page"]')).toBeNull();
  });
});
