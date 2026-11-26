import { Showcase } from "@/components/showcase";
import { PublicShell } from "@/components/shells";

export const metadata = {
  title: "نمایش نمونه رابط | نماد ایران",
  robots: { index: false, follow: false },
};

export default function ShowcasePage() {
  return (
    <PublicShell>
      <main id="main-content">
        <Showcase />
      </main>
    </PublicShell>
  );
}
