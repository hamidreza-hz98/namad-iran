import sanitizeHtml from "sanitize-html";
import { decodeHTML } from "entities";
import { isRich, RICH_PREFIX } from "./rich-format";
export function richHtml(value: string): string {
  return sanitizeHtml(value.slice(RICH_PREFIX.length), {
    allowedTags: [
      "p",
      "br",
      "strong",
      "em",
      "u",
      "s",
      "h2",
      "h3",
      "ul",
      "ol",
      "li",
      "blockquote",
      "a",
    ],
    allowedAttributes: {
      a: ["href", "title"],
      p: ["style"],
      h2: ["style"],
      h3: ["style"],
    },
    allowedStyles: { "*": { "text-align": [/^(left|right|center|justify)$/] } },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowProtocolRelative: false,
  });
}
export function plainText(value: string): string {
  if (!isRich(value)) return value;
  return decodeHTML(
    sanitizeHtml(
      richHtml(value)
        .replace(/<\/(p|h2|h3|li|blockquote)>/g, "</$1> ")
        .replace(/<br\s*\/?\s*>/g, " "),
      { allowedTags: [], allowedAttributes: {} },
    ),
  ).trim();
}
