import { HeroSection } from "@/components/landing/hero-section";
import { StatsStrip } from "@/components/landing/stats-strip";
import { BrandsStrip } from "@/components/landing/brands-strip";
import { BannerCarousel } from "@/components/landing/banner-carousel";
import { CategoriesSection } from "@/components/landing/categories-section";
import { CoursesCarousel } from "@/components/landing/courses-carousel";
import { WhyGrotutor } from "@/components/landing/why-grotutor";
import { AboutTeaser } from "@/components/landing/about-teaser";
import { InstructorsSection } from "@/components/landing/instructors-section";
import { TestimonialsSection } from "@/components/landing/testimonials-section";
import { WorkshopCta } from "@/components/landing/workshop-cta";
import { FaqSection } from "@/components/landing/faq-section";
import { CodingRail } from "@/components/landing/coding-rail";
import { ExploreSection } from "@/components/landing/explore-section";
import { ServicesTeaser } from "@/components/landing/services-teaser";
import { getBanners, getHomeSections } from "@/lib/public-content";
import { homeCopy } from "@/lib/home-copy";
import { mergeHomeSectionOrder } from "@/lib/home-section-order";
import { landingMetadata } from "@/lib/landing-meta";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return landingMetadata();
}

async function BannersBlock() {
  const [banners, sections] = await Promise.all([getBanners(), getHomeSections()]);
  return <BannerCarousel banners={banners} copy={homeCopy(sections, "banners")} />;
}

async function CategoriesBlock() {
  const sections = await getHomeSections();
  return <CategoriesSection copy={homeCopy(sections, "categories")} />;
}

async function CoursesBlock() {
  const sections = await getHomeSections();
  return <CoursesCarousel copy={homeCopy(sections, "courses")} />;
}

async function CodingBlock() {
  const sections = await getHomeSections();
  return <CodingRail copy={homeCopy(sections, "coding")} />;
}

const SECTIONS: Record<string, () => React.ReactNode> = {
  hero: () => <HeroSection />,
  stats: () => <StatsStrip />,
  brands: () => <BrandsStrip />,
  banners: () => <BannersBlock />,
  explore: () => <ExploreSection />,
  categories: () => <CategoriesBlock />,
  courses: () => <CoursesBlock />,
  coding: () => <CodingBlock />,
  why: () => <WhyGrotutor />,
  about: () => <AboutTeaser />,
  instructors: () => <InstructorsSection />,
  testimonials: () => <TestimonialsSection />,
  workshop: () => <WorkshopCta />,
  faq: () => <FaqSection />,
  services: () => <ServicesTeaser />,
};

const KNOWN_SECTIONS = new Set(Object.keys(SECTIONS));

export default async function HomePage() {
  const configured = await getHomeSections();
  const order = mergeHomeSectionOrder(configured, KNOWN_SECTIONS);

  return (
    <div className="flex flex-col">
      {order.map((key) => {
        const render = SECTIONS[key];
        return render ? (
          <div id={`home-${key}`} key={key} className="scroll-mt-20">
            {render()}
          </div>
        ) : null;
      })}
    </div>
  );
}
