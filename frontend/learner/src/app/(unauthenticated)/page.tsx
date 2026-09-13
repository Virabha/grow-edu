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
import { CodingRail } from "@/components/landing/coding-rail";
import { ExploreSection } from "@/components/landing/explore-section";
import { getBanners, getHomeSections } from "@/lib/public-content";

async function BannersBlock() {
  const banners = await getBanners();
  return <BannerCarousel banners={banners} />;
}

export const metadata: Metadata = {
  title: "grotutor — Batches, courses, and coding tests",
  description:
    "Live batches for exams, career courses, and a coding lab for students and teachers.",
  openGraph: {
    title: "grotutor — Batches, courses, and coding tests",
    description:
      "Live batches for exams, career courses, and a coding lab for students and teachers.",
    url: "https://grotutor.com",
    siteName: "grotutor",
    type: "website",
  },
};

const SECTIONS: Record<string, () => React.ReactNode> = {
  hero: () => <HeroSection />,
  stats: () => <StatsStrip />,
  brands: () => <BrandsStrip />,
  banners: () => <BannersBlock />,
  explore: () => <ExploreSection />,
  categories: () => <CategoriesSection />,
  courses: () => <CoursesCarousel />,
  coding: () => <CodingRail />,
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
  "explore",
  "coding",
];

function withMarketplaceRails(keys: string[], hidden: Set<string>): string[] {
  const out = [...keys];
  if (!hidden.has("explore") && !out.includes("explore")) {
    const at = out.indexOf("banners");
    out.splice(at >= 0 ? at + 1 : Math.min(1, out.length), 0, "explore");
  }
  if (!hidden.has("coding") && !out.includes("coding")) {
    const at = out.indexOf("courses");
    out.splice(at >= 0 ? at + 1 : out.length, 0, "coding");
  }
  return out;
}

export default async function HomePage() {
  const configured = await getHomeSections();

  const hidden = new Set(
    configured.filter((s) => !s.isVisible).map((s) => s.key),
  );

  const order =
    configured.length > 0
      ? withMarketplaceRails(
          configured
            .filter((s) => s.isVisible && SECTIONS[s.key])
            .map((s) => s.key),
          hidden,
        )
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
