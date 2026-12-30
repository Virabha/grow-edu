import type { Metadata } from "next";
import { Instrument_Serif } from "next/font/google";
import "@/components/home/home.css";
import { loadHomeData, type HomeSectionProps } from "@/components/home/home-data";
import { HomeAbout } from "@/components/home/sections/about";
import { HomeBanners } from "@/components/home/sections/banners";
import { HomeBrands } from "@/components/home/sections/brands";
import { HomeCategories } from "@/components/home/sections/categories";
import { HomeCoding } from "@/components/home/sections/coding";
import { HomeCourses } from "@/components/home/sections/courses";
import { HomeExplore } from "@/components/home/sections/explore";
import { HomeFaq } from "@/components/home/sections/faq";
import { HomeHero } from "@/components/home/sections/hero";
import { HomeInstructors } from "@/components/home/sections/instructors";
import { HomeServices } from "@/components/home/sections/services";
import { HomeStats } from "@/components/home/sections/stats";
import { HomeTestimonials } from "@/components/home/sections/testimonials";
import { HomeWhy } from "@/components/home/sections/why";
import { HomeWorkshop } from "@/components/home/sections/workshop";
import { homeCopy } from "@/lib/home-copy";
import { mergeHomeSectionOrder } from "@/lib/home-section-order";
import { landingMetadata } from "@/lib/landing-meta";

export const dynamic = "force-dynamic";

const display = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-home-display",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const metadata = await landingMetadata();
  return { ...metadata, robots: { index: false, follow: false } };
}

const SECTIONS: Record<string, (props: HomeSectionProps) => React.ReactNode> = {
  hero: HomeHero,
  stats: HomeStats,
  brands: HomeBrands,
  banners: HomeBanners,
  explore: HomeExplore,
  categories: HomeCategories,
  courses: HomeCourses,
  coding: HomeCoding,
  why: HomeWhy,
  about: HomeAbout,
  instructors: HomeInstructors,
  testimonials: HomeTestimonials,
  workshop: HomeWorkshop,
  faq: HomeFaq,
  services: HomeServices,
};

const KNOWN_SECTIONS = new Set(Object.keys(SECTIONS));

export default async function HomePreviewPage() {
  const data = await loadHomeData();
  const order = mergeHomeSectionOrder(data.sections, KNOWN_SECTIONS);

  return (
    <div className={`home2 flex flex-col ${display.variable}`}>
      {order.map((key) => {
        const Section = SECTIONS[key];
        return Section ? (
          <div id={`home-${key}`} key={key} className="scroll-mt-20">
            <Section data={data} copy={homeCopy(data.sections, key)} />
          </div>
        ) : null;
      })}
    </div>
  );
}
