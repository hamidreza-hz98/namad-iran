import { notFound } from "next/navigation";
import { getExhibition } from "@/lib/content/exhibition";
import { isExhibitionType } from "@/lib/content/exhibition-shared";
import { ExhibitionViewer } from "@/components/exhibition-viewer";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "نمایشگاه دیجیتال | نماد ایران",
  robots: { index: false, follow: true },
};
export default async function Page({
  params,
}: {
  params: Promise<{ type: string }>;
}) {
  const { type } = await params;
  if (!isExhibitionType(type)) notFound();
  const result = await getExhibition(type)
    .then((slides) => ({ slides, error: false }))
    .catch(() => ({ slides: [], error: true }));
  return (
    <ExhibitionViewer type={type} slides={result.slides} error={result.error} />
  );
}
