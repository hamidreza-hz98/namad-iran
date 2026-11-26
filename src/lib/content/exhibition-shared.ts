export const exhibitionTypes = [
  "products",
  "services",
  "industries",
  "portfolio",
] as const;
export type ExhibitionType = (typeof exhibitionTypes)[number];
export type ExhibitionRecord = {
  id: string;
  slug: string;
  title: string;
  description: string;
  imageIds: string[];
};
export type ExhibitionSlide = {
  itemId: string;
  slug: string;
  title: string;
  description: string;
  image: string;
  alt: string;
  itemIndex: number;
  itemTotal: number;
  imageIndex: number;
  imageTotal: number;
};
export function isExhibitionType(value: string): value is ExhibitionType {
  return (exhibitionTypes as readonly string[]).includes(value);
}
export function makeExhibitionSlides(
  items: ExhibitionRecord[],
  media: Map<string, string>,
): ExhibitionSlide[] {
  return items.flatMap((item, itemIndex) => {
    const images = [...new Set(item.imageIds)].filter((id) => media.has(id));
    const visible = images.length ? images : [""];
    return visible.map((image, index) => ({
      itemId: item.id,
      slug: item.slug,
      title: item.title,
      description: item.description,
      image,
      alt: image ? media.get(image) || item.title : "",
      itemIndex: itemIndex + 1,
      itemTotal: items.length,
      imageIndex: image ? index + 1 : 0,
      imageTotal: images.length,
    }));
  });
}
