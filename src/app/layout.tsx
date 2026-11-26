import type { Metadata } from "next";
import "@fontsource/vazirmatn/400.css";
import "@fontsource/vazirmatn/700.css";
import "./globals.css";
import { Providers } from "./providers";
import { DetailScrollReset } from "@/components/detail-scroll-reset";

export const metadata: Metadata = {
  title: "نماد ایران | چاپ و بسته‌بندی",
  description: "مهندسی، مشاوره و اجرای چاپ و بسته‌بندی در نماد ایران",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <Providers>
          <DetailScrollReset />
          {children}
        </Providers>
      </body>
    </html>
  );
}
