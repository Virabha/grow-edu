export function asRecord(
  value: unknown,
): Record<string, unknown> | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

export function str(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export type HeroMedia = {
  heroImageUrl?: string;
  demoVideoUrl?: string;
  mediaType?: "image" | "video";
  kicker?: string;
  headline?: string;
  subtitle?: string;
  searchPlaceholder?: string;
  searchButtonLabel?: string;
};

function firstUrl(...values: unknown[]): string | undefined {
  for (const value of values) {
    const next = str(value);
    if (next) return next;
  }
  return undefined;
}

export function parseHeroMedia(value: unknown): HeroMedia {
  const rec = asRecord(value);
  if (!rec) return {};
  const media = asRecord(rec.media);
  return {
    heroImageUrl:
      firstUrl(
        rec.heroImageUrl,
        rec.imageUrl,
        media?.heroImageUrl,
        media?.imageUrl,
        media?.url,
        media?.src,
      ) || undefined,
    demoVideoUrl: firstUrl(rec.demoVideoUrl, media?.demoVideoUrl, media?.videoUrl) || undefined,
    mediaType:
      rec.mediaType === "video" || media?.type === "video"
        ? "video"
        : rec.mediaType === "image" || media?.type === "image"
          ? "image"
          : undefined,
    kicker: str(rec.kicker) || undefined,
    headline: str(rec.headline) || undefined,
    subtitle: str(rec.subtitle) || undefined,
    searchPlaceholder: str(rec.searchPlaceholder) || undefined,
    searchButtonLabel: str(rec.searchButtonLabel) || undefined,
  };
}

export type HeroCard = {
  iconName: string;
  title: string;
  tags: string[];
};

export type HeroSlide = {
  badge: string;
  heading: string;
  sub: string;
  accent: string;
  ctaText: string;
  ctaLink: string;
  secondaryCtaText: string;
  secondaryCtaLink: string;
  rotatingWords: string[];
  cards: HeroCard[];
  mediaType: "image" | "video" | "cards";
  mediaUrl: string;
};

export type HeroStat = { value: string; label: string };

export type HeroShowcase = {
  slides: HeroSlide[];
  stats: HeroStat[];
  trendTitle: string;
  trendDetail: string;
  demoVideoUrl?: string;
};

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => str(item)).filter(Boolean);
}

function parseHeroCard(value: unknown): HeroCard | null {
  const row = asRecord(value);
  const title = str(row?.title);
  if (!title) return null;
  return {
    iconName: str(row?.iconName) || "BookOpen",
    title,
    tags: stringList(row?.tags),
  };
}

function parseHeroSlide(value: unknown): HeroSlide | null {
  const row = asRecord(value);
  const heading = str(row?.heading);
  if (!heading) return null;
  const mediaType = row?.mediaType;
  return {
    badge: str(row?.badge),
    heading,
    sub: str(row?.sub),
    accent: str(row?.accent) || "#6366f1",
    ctaText: str(row?.ctaText) || "Explore courses",
    ctaLink: str(row?.ctaLink) || "/batches",
    secondaryCtaText: str(row?.secondaryCtaText),
    secondaryCtaLink: str(row?.secondaryCtaLink),
    rotatingWords: stringList(row?.rotatingWords),
    cards: Array.isArray(row?.cards)
      ? row.cards.map(parseHeroCard).filter((card): card is HeroCard => card !== null)
      : [],
    mediaType: mediaType === "image" || mediaType === "video" ? mediaType : "cards",
    mediaUrl: str(row?.mediaUrl),
  };
}

export function parseHeroShowcase(value: unknown): HeroShowcase {
  const rec = asRecord(value);
  return {
    slides: Array.isArray(rec?.slides)
      ? rec.slides.map(parseHeroSlide).filter((slide): slide is HeroSlide => slide !== null)
      : [],
    stats: Array.isArray(rec?.stats)
      ? rec.stats.flatMap((item) => {
          const row = asRecord(item);
          const statValue = str(row?.value);
          const label = str(row?.label);
          return statValue && label ? [{ value: statValue, label }] : [];
        })
      : [],
    trendTitle: str(rec?.trendTitle),
    trendDetail: str(rec?.trendDetail),
    demoVideoUrl: str(rec?.demoVideoUrl) || undefined,
  };
}

export type AboutHero = {
  title: string;
  subtitle: string;
};

export type AboutVisionCard = {
  key: string;
  iconName: string;
  title: string;
  text: string;
};

export type AboutEmployee = {
  designation: string;
  name: string;
};

export type AboutDirector = {
  name: string;
  designation: string;
  bio: string;
  photoUrl: string;
};

export type AboutValueItem = {
  iconName: string;
  title: string;
  description: string;
};

export type AboutContent = {
  hero: AboutHero;
  visionCards: AboutVisionCard[];
  values: AboutValueItem[];
  offerings: AboutValueItem[];
  directors: AboutDirector[];
  employees: AboutEmployee[];
};

function parseEmployee(value: unknown): AboutEmployee | null {
  const rec = asRecord(value);
  if (!rec) return null;
  const designation = str(rec.designation);
  const name = str(rec.name);
  if (!designation && !name) return null;
  return { designation, name };
}

function parseDirector(value: unknown): AboutDirector | null {
  const rec = asRecord(value);
  if (!rec) return null;
  const name = str(rec.name);
  const designation = str(rec.designation);
  const bio = str(rec.bio);
  const photoUrl = str(rec.photoUrl);
  if (!name && !designation && !bio && !photoUrl) return null;
  return { name, designation, bio, photoUrl };
}

function parseValueRow(value: unknown): AboutValueItem | null {
  const row = asRecord(value);
  if (!row) return null;
  const title = str(row.title);
  const description = str(row.description);
  if (!title && !description) return null;
  return {
    iconName: str(row.iconName) || str(row.icon),
    title,
    description,
  };
}

function parseNamedItems(value: unknown): AboutValueItem[] {
  const rec = asRecord(value);
  const items = Array.isArray(value) ? value : rec?.items;
  if (!Array.isArray(items)) return [];
  return items
    .map(parseValueRow)
    .filter((item): item is AboutValueItem => item !== null);
}

export function parseAboutContent(settings: Record<string, unknown>): AboutContent {
  const heroRec = asRecord(settings.aboutHero);
  const aboutRec = asRecord(settings.about);
  const vm = asRecord(settings.aboutVisionMission);
  const leadership = asRecord(settings.aboutLeadership);

  const visionCards: AboutVisionCard[] = [
    {
      key: "vision",
      iconName: str(vm?.visionIcon),
      title: str(vm?.visionTitle),
      text: str(vm?.visionText),
    },
    {
      key: "mission",
      iconName: str(vm?.missionIcon),
      title: str(vm?.missionTitle),
      text: str(vm?.missionText),
    },
  ].filter((card) => card.title || card.text);

  const directors = Array.isArray(leadership?.importantDirectors)
    ? leadership.importantDirectors
        .map(parseDirector)
        .filter((d): d is AboutDirector => d !== null)
    : [];

  const employees = Array.isArray(leadership?.employees)
    ? leadership.employees
        .map(parseEmployee)
        .filter((e): e is AboutEmployee => e !== null)
    : [];

  const values = parseNamedItems(settings.aboutValues);

  return {
    hero: {
      title: str(heroRec?.title) || str(aboutRec?.heroTitle),
      subtitle: str(heroRec?.subtitle) || str(aboutRec?.heroDescription),
    },
    visionCards,
    values: values.length > 0 ? values : parseNamedItems(aboutRec?.values),
    offerings: parseNamedItems(settings.aboutWhatWeOffer),
    directors,
    employees,
  };
}

export function aboutHasContent(about: AboutContent): boolean {
  return Boolean(
    about.hero.title ||
      about.hero.subtitle ||
      about.visionCards.length > 0 ||
      about.values.length > 0 ||
      about.offerings.length > 0 ||
      about.directors.length > 0 ||
      about.employees.length > 0,
  );
}
