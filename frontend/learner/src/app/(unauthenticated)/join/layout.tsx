import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Join Your Organisation",
  description: "Accept your organisation's invite and claim your seat on grotutor.",
  robots: { index: false, follow: false },
};

export default function JoinLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
