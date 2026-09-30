import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Corporate dashboard",
  description:
    "Seats claimed, batches available and contract status for your organisation.",
  robots: { index: false, follow: false },
};

export default function CorporateDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
