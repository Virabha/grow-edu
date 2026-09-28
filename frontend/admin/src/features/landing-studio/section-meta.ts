export const RECOMMENDED_ORDER = [
  "banners",
  "hero",
  "categories",
  "courses",
  "why",
  "instructors",
  "workshop",
  "faq",
  "testimonials",
  "about",
  "stats",
  "services",
  "brands",
  "explore",
  "coding",
] as const;

export const SECTION_LABELS: Record<string, string> = {
  banners: "Banner",
  hero: "Hero",
  categories: "Categories",
  courses: "Courses",
  why: "Why choose us",
  instructors: "Instructors",
  workshop: "Join cards",
  faq: "FAQ",
  testimonials: "Testimonials",
  about: "About",
  stats: "Stats",
  services: "Services",
  brands: "Brands",
  explore: "Explore",
  coding: "Coding",
  footer: "Footer",
  "page-chrome": "Other pages",
};

export function sectionLabel(key: string, name?: string | null) {
  const titled = name?.trim();
  if (titled) return titled;
  return SECTION_LABELS[key] ?? key;
}

export function isShowcaseOrder(keys: string[]) {
  const known = new Set<string>(RECOMMENDED_ORDER);
  const wanted = RECOMMENDED_ORDER.filter((key) => keys.includes(key));
  const extras = keys.filter((key) => !known.has(key));
  const target = [...wanted, ...extras];
  return keys.length === target.length && keys.every((key, index) => key === target[index]);
}

export function showcaseOrderIds(sections: { id: string; key: string }[]) {
  const byKey = new Map(sections.map((section) => [section.key, section.id]));
  const ordered: string[] = [];
  for (const key of RECOMMENDED_ORDER) {
    const id = byKey.get(key);
    if (id) ordered.push(id);
  }
  for (const section of sections) {
    if (!ordered.includes(section.id)) ordered.push(section.id);
  }
  return ordered;
}

export type FeaturedPick = {
  batchId: string;
  slug: string;
  title: string;
  thumbnail: string | null;
  deliveryMode: string;
  categoryId: string | null;
};

export type CopyDraft = {
  name: string;
  subtitle: string;
  kicker: string;
  actionLabel: string;
  actionHref: string;
  cardStyle: string;
  layout: string;
  imageUrl: string;
  featured: FeaturedPick[];
  categoryIds: string[];
  extras: Record<string, string>;
};
