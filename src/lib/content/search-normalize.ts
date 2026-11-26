import { plainText } from "./rich-text";
export function normalizeSearch(value: string) {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[يىئ]/g, "ی")
    .replace(/[كک]/g, "ک")
    .replace(/ة/g, "ه")
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[\u064b-\u065f\u0670\u0640]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}
export function searchTokens(...values: string[]) {
  const words = normalizeSearch(values.map(plainText).join(" "))
    .split(" ")
    .filter(Boolean)
    .slice(0, 500);
  const tokens = new Set<string>();
  for (const word of words)
    for (let i = 2; i <= Math.min([...word].length, 32); i++)
      tokens.add([...word].slice(0, i).join(""));
  return [...tokens].slice(0, 5000);
}
export function searchTerms(value: string) {
  if (value.length > 160) return [];
  const words = normalizeSearch(value).split(" ").filter(Boolean);
  if (
    !words.length ||
    words.length > 6 ||
    words.some((word) => [...word].length < 2 || [...word].length > 32)
  )
    return [];
  return [...new Set(words)];
}
