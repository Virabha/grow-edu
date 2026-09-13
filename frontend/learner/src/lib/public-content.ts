export const TESTIMONIALS_TAG = "cms-testimonials";
export const HOME_SECTIONS_TAG = "cms-home-sections";
export const CONTENT_BLOCKS_TAG = "cms-content-blocks";
export const PAGES_TAG = "cms-pages";

export interface StatItem {
  value: string;
  suffix: string;
  label: string;
}

export interface WorkshopCtaBlock {
  learnerTitle: string;
  learnerPoints: string[];
  learnerCtaText: string;
  learnerCtaLink: string;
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

function apiBase(): string {
  return (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:6000").replace(/\/$/, "");
}

async function fetchPublic<T>(path: string, tag: string, fallback: T): Promise<T> {
  try {
    const res = await fetch(`${apiBase()}${path}`, {
      next: { tags: [tag], revalidate: 3600 },
    });
    if (!res.ok) return fallback;
    return (await res.json()) as T;
  } catch {
    return fallback;
  }
}

export function getTestimonials(): Promise<PublicTestimonial[]> {
  return fetchPublic<PublicTestimonial[]>("/cms/testimonials", TESTIMONIALS_TAG, []);
}

export function getHomeSections(): Promise<PublicHomeSection[]> {
  return fetchPublic<PublicHomeSection[]>("/home-sections/public", HOME_SECTIONS_TAG, []);
}

export async function getBanners(): Promise<PublicBanner[]> {
  const data = await fetchPublic<unknown>("/cms/banners", "cms-banners", []);
  return Array.isArray(data) ? (data as PublicBanner[]) : [];
}

type ContentBlocks = Record<string, Record<string, unknown>>;

async function getContentBlocks(): Promise<ContentBlocks> {
  return fetchPublic<ContentBlocks>("/public/content-blocks", CONTENT_BLOCKS_TAG, {});
}

function asStrings(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((v): v is string => typeof v === "string")
    : [];
}

function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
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
    learnerTitle: str(block.learnerTitle, "For learners"),
    learnerPoints,
    learnerCtaText: str(block.learnerCtaText, "Browse batches"),
    learnerCtaLink: str(block.learnerCtaLink, "/batches"),
    instructorTitle: str(block.instructorTitle, "For instructors"),
    instructorPoints,
    instructorCtaText: str(block.instructorCtaText, "Teach with us"),
    instructorCtaLink: str(block.instructorCtaLink, "/become-teacher"),
  };
}
