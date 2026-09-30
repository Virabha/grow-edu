import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Corporate users and seats",
  description:
    "Add learners, assign contract seats and organise your roster into groups.",
  robots: { index: false, follow: false },
};

export default function CorporateUsersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
