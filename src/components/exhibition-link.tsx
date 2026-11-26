import Link from "next/link";
import type { ExhibitionType } from "@/lib/content/exhibition-shared";
export function ExhibitionLink({ type }: { type: ExhibitionType }) {
  return (
    <div className="exhibition-entry">
      <span className="exhibition-entry-icon" aria-hidden="true">
        ✦
      </span>
      <div>
        <strong>نمایشگاه دیجیتال</strong>
        <small>نمایش پیوسته تمام تصاویر</small>
      </div>
      <Link href={`/exhibition/${type}`}>
        ورود به حالت کاتالوگ <span aria-hidden="true">↖</span>
      </Link>
    </div>
  );
}
