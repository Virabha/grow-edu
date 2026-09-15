export const CANONICAL_HOME_ORDER = [
  "hero",
  "stats",
  "brands",
  "banners",
  "explore",
  "categories",
  "courses",
  "coding",
  "why",
  "about",
  "instructors",
  "testimonials",
  "workshop",
  "faq",
  "services",
] as const;

export type CanonicalHomeKey = (typeof CANONICAL_HOME_ORDER)[number];

export function mergeHomeSectionOrder(
  configured: { key: string; isVisible?: boolean }[],
  known: ReadonlySet<string>,
): string[] {
  const hidden = new Set(
    configured.filter((section) => section.isVisible === false).map((section) => section.key),
  );
  const configuredKeys = new Set(configured.map((section) => section.key));
  const visible = configured
    .filter((section) => section.isVisible !== false && known.has(section.key))
    .map((section) => section.key);

  const out =
    visible.length > 0
      ? [...visible]
      : CANONICAL_HOME_ORDER.filter((key) => known.has(key) && !hidden.has(key));
  const present = new Set(out);

  for (const key of CANONICAL_HOME_ORDER) {
    if (!known.has(key) || present.has(key) || hidden.has(key)) continue;
    if (configuredKeys.has(key)) continue;
    const canonicalIndex = CANONICAL_HOME_ORDER.indexOf(key);
    let insertAt = out.length;
    for (let i = canonicalIndex - 1; i >= 0; i--) {
      const prev = CANONICAL_HOME_ORDER[i];
      if (!prev) continue;
      const at = out.indexOf(prev);
      if (at !== -1) {
        insertAt = at + 1;
        break;
      }
    }
    out.splice(insertAt, 0, key);
    present.add(key);
  }

  return out.filter((key) => known.has(key) && !hidden.has(key));
}
