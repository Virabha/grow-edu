import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Accept Your Invitation",
  description: "Accept your course invitation and start learning on grotutor.",
  robots: { index: false, follow: false },
};

export default function AcceptInvitationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
