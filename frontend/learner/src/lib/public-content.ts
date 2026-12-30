import { cache } from "react";
import type { BatchesListResponse } from "./api/services/batches";
import type { Category } from "./api/services/categories";
import { getPublicJson } from "./public-http";

export const TESTIMONIALS_TAG = "cms-testimonials";
export const HOME_SECTIONS_TAG = "cms-home-sections";
export const CONTENT_BLOCKS_TAG = "cms-content-blocks";
export const PAGES_TAG = "cms-pages";
export const FAQS_TAG = "cms-faqs";
export const WHY_TAG = "cms-why-choose-us";
export const INSTRUCTORS_TAG = "cms-instructors";
export const SERVICES_TAG = "cms-services";
export const SITE_SETTINGS_TAG = "cms-site-settings";

export interface StatItem {
  value: string;
  suffix: string;
  label: string;
}

export interface WorkshopCtaBlock {
  headingKicker: string;
  heading: string;
  subheading: string;
  learnerKicker: string;
  learnerTitle: string;
  learnerPoints: string[];
  learnerCtaText: string;
  learnerCtaLink: string;
  instructorKicker: string;
  instructorTitle: string;
  instructorPoints: string[];
  instructorCtaText: string;
  instructorCtaLink: string;
}

export interface PublicTestimonial {
  testimonialId: string;
  name: string;
  role: string | null;
  company: string | null;
  rating: number;
  text: string;
  course: string | null;
  avatarUrl: string | null;
}

export interface PublicHomeSection {
  id: string;
  key: string;
  name: string | null;
  subtitle: string | null;
  displayOrder: number;
  isVisible: boolean;
  config?: Record<string, unknown> | null;
}

export interface PublicBanner {
  bannerId: string;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  ctaText: string | null;
  ctaLink: string | null;
  secondaryCtaText: string | null;
  secondaryCtaLink: string | null;
  badgeText: string | null;
}

export interface PublicFaq {
  faqId: string;
  question: string;
  answer: string;
}

export interface PublicWhyItem {
  id: string;
  iconName: string;
  iconColor: string | null;
  iconBg: string | null;
  title: string;
  description: string | null;
}

export interface PublicInstructor {
  profileId: string;
  userId: string;
  name: string;
  expertise: string[];
  experience: string | null;
  avatarUrl: string | null;
}

export interface PublicService {
  serviceId: string;
  title: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  iconName: string | null;
}

export interface ExploreTile {
  href: string;
  mark: string;
  title: string;
  detail: string;
  tone: "batch" | "course" | "neutral";
  actionLabel: string;
}

export type PageChrome = Record<string, string>;

export interface AboutTeaser {
  title: string;
  subtitle: string;
  visionTitle: string;
  visionText: string;
  visionIcon: string;
  missionTitle: string;
  missionText: string;
  missionIcon: string;
}

const loadPublic = cache((path: string) => getPublicJson<unknown>(path, undefined));

async function fetchPublic<T>(path: string, _tag: string, fallback: T): Promise<T> {
  const data = await loadPublic(path);
  return data === undefined || data === null ? fallback : (data as T);
}

export function getPublicCategories(): Promise<Category[]> {
  return fetchPublicList<Category>("/categories", "categories");
}

export function getPublicBatches(): Promise<BatchesListResponse | null> {
  return fetchPublic<BatchesListResponse | null>(
    "/batches?limit=20",
    "batches",
    null,
  );
}

async function fetchPublicList<T>(path: string, tag: string): Promise<T[]> {
  const data = await fetchPublic<unknown>(path, tag, []);
  return Array.isArray(data) ? (data as T[]) : [];
}

function asStrings(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((v): v is string => typeof v === "string")
    : [];
}

function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

export function getTestimonials(): Promise<PublicTestimonial[]> {
  return fetchPublicList<PublicTestimonial>("/cms/testimonials", TESTIMONIALS_TAG);
}

export function getHomeSections(): Promise<PublicHomeSection[]> {
  return fetchPublicList<PublicHomeSection>("/home-sections/public", HOME_SECTIONS_TAG);
}

export function getBanners(): Promise<PublicBanner[]> {
  return fetchPublicList<PublicBanner>("/cms/banners", "cms-banners");
}

export function getFaqs(): Promise<PublicFaq[]> {
  return fetchPublicList<PublicFaq>("/cms/faqs", FAQS_TAG);
}

export function getWhyChooseUs(): Promise<PublicWhyItem[]> {
  return fetchPublicList<PublicWhyItem>("/cms/why-choose-us", WHY_TAG);
}

export function getPublicInstructors(): Promise<PublicInstructor[]> {
  return fetchPublicList<PublicInstructor>("/cms/instructors", INSTRUCTORS_TAG);
}

export function getPublicServices(): Promise<PublicService[]> {
  return fetchPublicList<PublicService>("/cms/services", SERVICES_TAG);
}

type ContentBlocks = Record<string, Record<string, unknown>>;

async function getContentBlocks(): Promise<ContentBlocks> {
  return fetchPublic<ContentBlocks>("/public/content-blocks", CONTENT_BLOCKS_TAG, {});
}

export async function getStats(): Promise<StatItem[]> {
  const blocks = await getContentBlocks();
  const items = blocks.stats?.items;
  if (!Array.isArray(items)) return [];
  return items
    .filter((i): i is Record<string, unknown> => typeof i === "object" && i !== null)
    .map((i) => ({
      value: str(i.value),
      suffix: str(i.suffix),
      label: str(i.label),
    }))
    .filter((i) => i.value || i.label);
}

export async function getWorkshopCta(): Promise<WorkshopCtaBlock | null> {
  const blocks = await getContentBlocks();
  const block = blocks["workshop-cta"];
  if (!block) return null;

  const learnerPoints = asStrings(block.learnerPoints);
  const instructorPoints = asStrings(block.instructorPoints);
  if (learnerPoints.length === 0 && instructorPoints.length === 0) return null;

  return {
    headingKicker: str(block.headingKicker),
    heading: str(block.heading),
    subheading: str(block.subheading),
    learnerKicker: str(block.learnerKicker),
    learnerTitle: str(block.learnerTitle),
    learnerPoints,
    learnerCtaText: str(block.learnerCtaText),
    learnerCtaLink: str(block.learnerCtaLink),
    instructorKicker: str(block.instructorKicker),
    instructorTitle: str(block.instructorTitle),
    instructorPoints,
    instructorCtaText: str(block.instructorCtaText),
    instructorCtaLink: str(block.instructorCtaLink),
  };
}

export async function getExploreTiles(): Promise<ExploreTile[]> {
  const blocks = await getContentBlocks();
  const items = blocks.explore?.tiles;
  if (!Array.isArray(items)) return [];
  return items
    .filter((row): row is Record<string, unknown> => typeof row === "object" && row !== null)
    .map((row) => {
      const tone: ExploreTile["tone"] =
        row.tone === "course" || row.tone === "batch" ? row.tone : "neutral";
      return {
        href: str(row.href),
        mark: str(row.mark),
        title: str(row.title),
        detail: str(row.detail),
        tone,
        actionLabel: str(row.actionLabel),
      };
    })
    .filter((tile) => tile.href && (tile.title || tile.detail));
}

export async function getPageChrome(): Promise<PageChrome> {
  const blocks = await getContentBlocks();
  const block = blocks["page-chrome"];
  if (!block) return {};
  const out: PageChrome = {};
  for (const [key, value] of Object.entries(block)) {
    if (typeof value === "string" && value.trim()) out[key] = value.trim();
  }
  return out;
}

export function getPublicSiteSettings(): Promise<Record<string, unknown>> {
  return fetchPublic<Record<string, unknown>>("/cms/site-settings", SITE_SETTINGS_TAG, {});
}

export async function getAboutTeaser(): Promise<AboutTeaser | null> {
  const settings = await fetchPublic<Record<string, unknown>>(
    "/cms/site-settings",
    SITE_SETTINGS_TAG,
    {},
  );
  const hero = asRecord(settings.aboutHero);
  const vision = asRecord(settings.aboutVisionMission);
  const teaser: AboutTeaser = {
    title: str(hero?.title).trim(),
    subtitle: str(hero?.subtitle).trim(),
    visionTitle: str(vision?.visionTitle).trim(),
    visionText: str(vision?.visionText).trim(),
    visionIcon: str(vision?.visionIcon).trim(),
    missionTitle: str(vision?.missionTitle).trim(),
    missionText: str(vision?.missionText).trim(),
    missionIcon: str(vision?.missionIcon).trim(),
  };
  const hasCopy = [
    teaser.title,
    teaser.subtitle,
    teaser.visionTitle,
    teaser.visionText,
    teaser.missionTitle,
    teaser.missionText,
  ].some(Boolean);
  return hasCopy ? teaser : null;
}
