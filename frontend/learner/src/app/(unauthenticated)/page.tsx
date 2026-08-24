import { Fragment } from "react";
import type { Metadata } from "next";
import { HeroSection } from "@/components/landing/hero-section";
import { StatsStrip } from "@/components/landing/stats-strip";
import { BrandsStrip } from "@/components/landing/brands-strip";
import { BannerCarousel } from "@/components/landing/banner-carousel";
import { CategoriesSection } from "@/components/landing/categories-section";
import { CoursesCarousel } from "@/components/landing/courses-carousel";
import { WhyGrotutor } from "@/components/landing/why-grotutor";
import { InstructorsSection } from "@/components/landing/instructors-section";
import { TestimonialsSection } from "@/components/landing/testimonials-section";
import { WorkshopCta } from "@/components/landing/workshop-cta";
import { FaqSection } from "@/components/landing/faq-section";
import { getHomeSections } from "@/lib/public-content";

export const metadata: Metadata = {
  title: "grotutor — Build the career you've always wanted",
  description:
    "grotutor is India's outcomes-first online learning platform. 500+ expert-led courses across academics, executive programs, and languages. Learn from mentors who've built real careers.",
  openGraph: {
    title: "grotutor — Build the career you've always wanted",
    description:
      "500+ expert-led courses across academics, executive programs, and languages. Outcomes-first online learning.",
    url: "https://grotutor.com",
    siteName: "grotutor",
    type: "website",
  },
};

const SECTIONS: Record<string, () => React.ReactNode> = {
  hero: () => <HeroSection />,
  stats: () => <StatsStrip />,
  brands: () => <BrandsStrip />,
  banners: () => <BannerCarousel />,
  categories: () => <CategoriesSection />,
  courses: () => <CoursesCarousel />,
  why: () => <WhyGrotutor />,
  instructors: () => <InstructorsSection />,
  testimonials: () => <TestimonialsSection />,
  workshop: () => <WorkshopCta />,
  faq: () => <FaqSection />,
};

const DEFAULT_ORDER = [
  "hero",
  "stats",
  "brands",
  "banners",
  "categories",
  "courses",
  "why",
  "instructors",
  "testimonials",
  "workshop",
  "faq",
];

export default async function HomePage() {
  const configured = await getHomeSections();

  const order =
    configured.length > 0
      ? configured.filter((s) => s.isVisible && SECTIONS[s.key]).map((s) => s.key)
      : DEFAULT_ORDER;

  return (
    <main className="flex flex-col">
      {order.map((key) => {
        const render = SECTIONS[key];
        return render ? <Fragment key={key}>{render()}</Fragment> : null;
      })}
    </main>
  );
}
