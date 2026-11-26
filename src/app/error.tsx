"use client";
import { useEffect, useState } from "react";
import { siteText, type SiteCopy } from "@/lib/content/site-copy";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [editableCopy, setEditableCopy] = useState<SiteCopy>({});
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/public-copy", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : {}))
      .then(setEditableCopy)
      .catch(() => {});
    return () => controller.abort();
  }, []);
  return (
    <main
      role="alert"
      style={{
        padding: "4rem 1.5rem",
        maxWidth: "48rem",
        marginInline: "auto",
      }}
    >
      <h1>{siteText(editableCopy, "b2f24d1b0e3460e4", "مشکلی پیش آمد")}</h1>
      <p>
        {siteText(editableCopy, "7902c517d2e937ac", "لطفاً دوباره تلاش کنید.")}
      </p>
      <button type="button" onClick={reset}>
        {siteText(editableCopy, "34cf196098b3685e", "تلاش دوباره")}
      </button>
    </main>
  );
}
