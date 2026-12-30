import type { BatchesListResponse } from "@/lib/api/services/batches";
import type { Category } from "@/lib/api/services/categories";
import type { SectionCopy } from "@/lib/home-copy";
import {
  getAboutTeaser,
  getBanners,
  getExploreTiles,
  getFaqs,
  getHomeSections,
  getPublicBatches,
  getPublicCategories,
  getPublicInstructors,
  getPublicServices,
  getPublicSiteSettings,
  getStats,
  getTestimonials,
  getWhyChooseUs,
  getWorkshopCta,
  type AboutTeaser,
  type ExploreTile,
  type PublicBanner,
  type PublicFaq,
  type PublicHomeSection,
  type PublicInstructor,
  type PublicService,
  type PublicTestimonial,
  type PublicWhyItem,
  type StatItem,
  type WorkshopCtaBlock,
} from "@/lib/public-content";
import { getSiteConfig, type SiteConfig } from "@/lib/site-config";

export type HomeData = {
  sections: PublicHomeSection[];
  settings: Record<string, unknown>;
  site: SiteConfig;
  banners: PublicBanner[];
  categories: Category[];
  batches: BatchesListResponse | null;
  why: PublicWhyItem[];
  instructors: PublicInstructor[];
  workshop: WorkshopCtaBlock | null;
  faqs: PublicFaq[];
  testimonials: PublicTestimonial[];
  about: AboutTeaser | null;
  stats: StatItem[];
  services: PublicService[];
  explore: ExploreTile[];
};

export type HomeSectionProps = {
  data: HomeData;
  copy: SectionCopy;
};

export async function loadHomeData(): Promise<HomeData> {
  const [
    sections,
    settings,
    site,
    banners,
    categories,
    batches,
    why,
    instructors,
    workshop,
    faqs,
    testimonials,
    about,
    stats,
    services,
    explore,
  ] = await Promise.all([
    getHomeSections(),
    getPublicSiteSettings(),
    getSiteConfig(),
    getBanners(),
    getPublicCategories(),
    getPublicBatches(),
    getWhyChooseUs(),
    getPublicInstructors(),
    getWorkshopCta(),
    getFaqs(),
    getTestimonials(),
    getAboutTeaser(),
    getStats(),
    getPublicServices(),
    getExploreTiles(),
  ]);
  return {
    sections,
    settings,
    site,
    banners,
    categories,
    batches,
    why,
    instructors,
    workshop,
    faqs,
    testimonials,
    about,
    stats,
    services,
    explore,
  };
}
