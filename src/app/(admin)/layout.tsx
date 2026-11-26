export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
export const metadata = { robots: { index: false, follow: false } };
