export type SlideCardDraft = {
  iconName: string;
  title: string;
  tags: string;
};

export type SlideDraft = {
  badge: string;
  heading: string;
  sub: string;
  accent: string;
  ctaText: string;
  ctaLink: string;
  secondaryCtaText: string;
  secondaryCtaLink: string;
  words: string;
  mediaType: "cards" | "image" | "video";
  mediaUrl: string;
  cards: SlideCardDraft[];
};

export type StatDraft = { value: string; label: string };

function str(value: unknown) {
  return typeof value === "string" ? value : "";
}

export function emptyCard(): SlideCardDraft {
  return { iconName: "BookOpen", title: "", tags: "" };
}

export function emptySlide(): SlideDraft {
  return {
    badge: "",
    heading: "",
    sub: "",
    accent: "#6366f1",
    ctaText: "Explore courses",
    ctaLink: "/batches",
    secondaryCtaText: "",
    secondaryCtaLink: "",
    words: "",
    mediaType: "cards",
    mediaUrl: "",
    cards: [emptyCard()],
  };
}

export function starterSlides(): SlideDraft[] {
  return [
    {
      badge: "Industry ready professional learning",
      heading: "Career focused {rotate} courses",
      sub: "Designed for the modern workforce",
      accent: "#6366f1",
      ctaText: "Explore courses",
      ctaLink: "/batches",
      secondaryCtaText: "",
      secondaryCtaLink: "",
      words: "Professional, Business, Finance, Engineering, Software",
      mediaType: "cards",
      mediaUrl: "",
      cards: [
        {
          iconName: "Briefcase",
          title: "Business & Finance",
          tags: "Strategic management, Financial management, Digital marketing",
        },
        {
          iconName: "Code2",
          title: "Software Engineering",
          tags: "AI & machine learning, Cloud computing, Full stack development",
        },
      ],
    },
    {
      badge: "Engineering entrance preparation",
      heading: "Personalized IIT-JEE {rotate} preparation",
      sub: "Physics, Chemistry, and Mathematics with mock tests and performance analytics.",
      accent: "#f97316",
      ctaText: "Start learning",
      ctaLink: "/batches",
      secondaryCtaText: "",
      secondaryCtaLink: "",
      words: "Mains, Advanced",
      mediaType: "cards",
      mediaUrl: "",
      cards: [
        { iconName: "Target", title: "IIT-JEE Mains & Advanced", tags: "Physics, Chemistry, Maths" },
        { iconName: "Blocks", title: "Foundation", tags: "Concept building, Problem solving" },
        { iconName: "Brain", title: "Rank booster", tags: "Mock tests, Previous papers" },
      ],
    },
    {
      badge: "Medical entrance training",
      heading: "Smart NEET preparation for future doctors",
      sub: "Biology, Physics, and Chemistry with mentorship and a full test series.",
      accent: "#10b981",
      ctaText: "Get started",
      ctaLink: "/batches",
      secondaryCtaText: "",
      secondaryCtaLink: "",
      words: "",
      mediaType: "cards",
      mediaUrl: "",
      cards: [
        { iconName: "Microscope", title: "NEET complete preparation", tags: "Biology, Physics, Chemistry" },
        { iconName: "BookOpen", title: "Foundation program", tags: "Concepts, NCERT, Practice tests" },
        { iconName: "Rocket", title: "Rank booster", tags: "Mock tests, Previous papers" },
      ],
    },
  ];
}

function parseCard(value: unknown): SlideCardDraft {
  const row = value !== null && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const tags = Array.isArray(row.tags) ? row.tags.filter((tag) => typeof tag === "string").join(", ") : str(row.tags);
  return {
    iconName: str(row.iconName) || "BookOpen",
    title: str(row.title),
    tags,
  };
}

export function slidesFromConfig(value: unknown): SlideDraft[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    const media = row.mediaType;
    return [
      {
        badge: str(row.badge),
        heading: str(row.heading),
        sub: str(row.sub),
        accent: str(row.accent) || "#6366f1",
        ctaText: str(row.ctaText),
        ctaLink: str(row.ctaLink),
        secondaryCtaText: str(row.secondaryCtaText),
        secondaryCtaLink: str(row.secondaryCtaLink),
        words: Array.isArray(row.rotatingWords)
          ? row.rotatingWords.filter((word) => typeof word === "string").join(", ")
          : "",
        mediaType: media === "image" || media === "video" ? media : "cards",
        mediaUrl: str(row.mediaUrl),
        cards: Array.isArray(row.cards) ? row.cards.map(parseCard) : [],
      },
    ];
  });
}

export function statsFromConfig(value: unknown): StatDraft[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    return [{ value: str(row.value), label: str(row.label) }];
  });
}

export function slidePayload(slide: SlideDraft) {
  const words = slide.words
    .split(",")
    .map((word) => word.trim())
    .filter(Boolean);
  return {
    badge: slide.badge.trim(),
    heading: slide.heading.trim(),
    sub: slide.sub.trim(),
    accent: slide.accent.trim() || "#6366f1",
    ctaText: slide.ctaText.trim(),
    ctaLink: slide.ctaLink.trim(),
    secondaryCtaText: slide.secondaryCtaText.trim(),
    secondaryCtaLink: slide.secondaryCtaLink.trim(),
    rotatingWords: words,
    mediaType: slide.mediaType,
    mediaUrl: slide.mediaUrl.trim(),
    cards: slide.cards
      .filter((card) => card.title.trim())
      .map((card) => ({
        iconName: card.iconName,
        title: card.title.trim(),
        tags: card.tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
      })),
  };
}
