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
  secondaryLabel: string;
  secondaryHref: string;
  cardStyle: string;
  layout: string;
  media: Record<string, string>;
  featured: FeaturedPick[];
  categoryIds: string[];
  extras: Record<string, string>;
};

export type MediaFieldKind = "image" | "video" | "text";

export type MediaFieldSpec = {
  field: string;
  label: string;
  kind: MediaFieldKind;
  aspectClassName?: string;
  cropAspect?: number;
};

export const MEDIA_FIELDS: Record<string, MediaFieldSpec[]> = {
  hero: [
    { field: "imageUrl", label: "Hero image (replaces the student)", kind: "image", aspectClassName: "aspect-[4/5]", cropAspect: 4 / 5 },
    { field: "mobileImageUrl", label: "Phone image (portrait)", kind: "image", aspectClassName: "aspect-[4/5]", cropAspect: 4 / 5 },
    { field: "videoUrl", label: "Hero video (replaces the student)", kind: "video" },
    { field: "mediaAlt", label: "Image description", kind: "text" },
    { field: "popularLabel", label: "Label before category chips", kind: "text" },
  ],
  why: [
    { field: "imageUrl", label: "First card image", kind: "image", aspectClassName: "aspect-[4/5]", cropAspect: 4 / 5 },
    { field: "videoUrl", label: "First card video", kind: "video" },
    { field: "mediaAlt", label: "Image description", kind: "text" },
  ],
  about: [
    { field: "imageUrl", label: "Image", kind: "image", aspectClassName: "aspect-video", cropAspect: 16 / 9 },
    { field: "videoUrl", label: "Video", kind: "video" },
    { field: "mediaAlt", label: "Image description", kind: "text" },
  ],
  workshop: [
    { field: "learnerImageUrl", label: "Learner card image", kind: "image", aspectClassName: "aspect-[4/3]", cropAspect: 4 / 3 },
    { field: "instructorImageUrl", label: "Instructor card image", kind: "image", aspectClassName: "aspect-[4/3]", cropAspect: 4 / 3 },
  ],
};

export const MEDIA_FIELD_NAMES = [
  ...new Set(Object.values(MEDIA_FIELDS).flatMap((specs) => specs.map((spec) => spec.field))),
];
