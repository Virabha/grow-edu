import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Corporate batches",
  description:
    "Batches your organisation's contracts include access to, and their contract status.",
  robots: { index: false, follow: false },
};

export default function CorporateBatchesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
