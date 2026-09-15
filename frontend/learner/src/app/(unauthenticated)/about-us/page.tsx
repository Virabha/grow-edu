import type { Metadata } from "next";
import { parseAboutContent } from "@/lib/cms-content";
import { getPublicInstructors, getPublicSiteSettings } from "@/lib/public-content";
import { AboutView } from "./_components/about-view";

export const metadata: Metadata = {
  title: "About grotutor",
  description:
    "Redefining the future of learning — bridging aspiration and achievement through technology, innovation, and expert-led education.",
};

export default async function AboutUsPage() {
  const [settings, instructors] = await Promise.all([
    getPublicSiteSettings(),
    getPublicInstructors(),
  ]);
  const about = parseAboutContent(settings);

  return <AboutView about={about} instructors={instructors} />;
}
