import { siteText } from "@/lib/content/site-copy";
import { getPublicSettings } from "@/lib/content/settings-cache";
import Link from "next/link";

export default async function NotFound() {
  const editableCopy = (await getPublicSettings()).siteCopy;
  return (
    <main
      style={{
        padding: "4rem 1.5rem",
        maxWidth: "48rem",
        marginInline: "auto",
      }}
    >
      <h1>{siteText(editableCopy, "f28d892a1a218e30", "صفحه پیدا نشد")}</h1>
      <p>
        {siteText(
          editableCopy,
          "d08b91ad649dc11d",
          "نشانی موردنظر موجود نیست یا تغییر کرده است.",
        )}
      </p>
      <Link href="/">
        {siteText(editableCopy, "6cb8046d55f24d5b", "بازگشت به صفحه اصلی")}
      </Link>
    </main>
  );
}
