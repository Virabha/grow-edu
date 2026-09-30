import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Corporate enrolments",
  description:
    "Contracts your organisation holds, their seat usage and who has claimed a seat.",
  robots: { index: false, follow: false },
};

export default function CorporateEnrolmentsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
