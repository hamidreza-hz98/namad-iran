import { isRich } from "@/lib/content/rich-format";
import { richHtml } from "@/lib/content/rich-text";
export function RichContent({ value }: { value: string }) {
  return isRich(value) ? (
    <div
      className="rich-content"
      dangerouslySetInnerHTML={{ __html: richHtml(value) }}
    />
  ) : (
    <div className="rich-content rich-content-plain">{value}</div>
  );
}
