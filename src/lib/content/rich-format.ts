export const RICH_PREFIX = "@rich:v1:";
export function isRich(value: string) {
  return value.startsWith(RICH_PREFIX);
}
export function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
export function editorContent(value: string) {
  return isRich(value)
    ? value.slice(RICH_PREFIX.length)
    : `<p>${escapeHtml(value).replace(/\n/g, "<br>")}</p>`;
}
