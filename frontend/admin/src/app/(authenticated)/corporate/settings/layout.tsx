import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Corporate settings",
  description:
    "Company contact details and account security for your organisation.",
  robots: { index: false, follow: false },
};

export default function CorporateSettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
