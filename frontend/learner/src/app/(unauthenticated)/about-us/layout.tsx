import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Meet the people behind grotutor — our leadership team and the instructors teaching on the platform.",
  openGraph: {
    title: "About Us | grotutor",
    description:
      "Meet the people behind grotutor — our leadership team and the instructors teaching on the platform.",
  },
};

export default function AboutUsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
