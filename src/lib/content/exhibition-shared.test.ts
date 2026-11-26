import { describe, expect, it } from "vitest";
import { makeExhibitionSlides } from "./exhibition-shared";
describe("exhibition slides", () => {
  it("keeps all items in order and displays each public image separately", () => {
    const items = Array.from({ length: 14 }, (_, i) => ({
      id: String(i),
      slug: `item-${i}`,
      title: `item ${i}`,
      description: "",
      imageIds: i === 0 ? ["a", "b", "c"] : i === 1 ? ["d", "e"] : [],
    }));
    const slides = makeExhibitionSlides(
      items,
      new Map([
        ["a", "A"],
        ["b", "B"],
        ["c", "C"],
        ["d", "D"],
        ["e", "E"],
      ]),
    );
    expect(slides.slice(0, 5).map((s) => s.image)).toEqual([
      "a",
      "b",
      "c",
      "d",
      "e",
    ]);
    expect(slides.slice(0, 5).map((s) => s.itemIndex)).toEqual([1, 1, 1, 2, 2]);
    expect(slides.at(-1)?.itemIndex).toBe(14);
    expect(slides.at(-1)?.imageTotal).toBe(0);
  });
  it("excludes missing or private images and avoids duplicates while retaining the item", () => {
    const items = [
      {
        id: "1",
        slug: "one",
        title: "یک",
        description: "",
        imageIds: ["a", "a", "private"],
      },
      {
        id: "2",
        slug: "two",
        title: "دو",
        description: "",
        imageIds: ["private"],
      },
    ];
    const slides = makeExhibitionSlides(items, new Map([["a", ""]]));
    expect(slides.map((s) => s.image)).toEqual(["a", ""]);
    expect(slides[0].alt).toBe("یک");
  });
});
