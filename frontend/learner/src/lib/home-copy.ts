import type { PublicHomeSection } from "./public-content";

export type FeaturedCourse = {
  batchId: string;
  slug: string;
  title: string;
  thumbnail: string | null;
  deliveryMode: string;
  categoryId: string | null;
};

export type SectionCopy = {
  kicker: string;
  title: string;
  description: string;
  actionLabel: string;
  actionHref: string;
  extra: Record<string, string>;
  raw: Record<string, unknown>;
};

function cfgStr(config: Record<string, unknown> | undefined, key: string): string {
  const value = config?.[key];
  return typeof value === "string" ? value.trim() : "";
}

export function homeCopy(
  sections: PublicHomeSection[],
  key: string,
): SectionCopy {
  const row = sections.find((section) => section.key === key);
  const config = row?.config ?? {};
  const extra: Record<string, string> = {};
  for (const [field, value] of Object.entries(config)) {
    if (typeof value === "string" && value.trim()) extra[field] = value.trim();
  }
  return {
    kicker: cfgStr(config, "kicker"),
    title: (row?.name ?? "").trim(),
    description: (row?.subtitle ?? "").trim(),
    actionLabel: cfgStr(config, "actionLabel"),
    actionHref: cfgStr(config, "actionHref"),
    extra,
    raw: config,
  };
}

export function idList(copy: SectionCopy, key: string): string[] {
  const value = copy.raw[key];
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.length > 0);
}

export function featuredCourses(copy: SectionCopy): FeaturedCourse[] {
  const value = copy.raw.featuredCourses;
  if (!Array.isArray(value)) return [];
  const picks: FeaturedCourse[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const slug = typeof row.slug === "string" ? row.slug : "";
    const title = typeof row.title === "string" ? row.title : "";
    if (!slug || !title) continue;
    picks.push({
      batchId: typeof row.batchId === "string" ? row.batchId : slug,
      slug,
      title,
      thumbnail: typeof row.thumbnail === "string" ? row.thumbnail : null,
      deliveryMode: typeof row.deliveryMode === "string" ? row.deliveryMode : "",
      categoryId: typeof row.categoryId === "string" ? row.categoryId : null,
    });
  }
  return picks;
}

export function extraStr(copy: SectionCopy, key: string): string {
  return copy.extra[key] ?? "";
}
