import { parseHeroMedia, parseHeroShowcase } from "@/lib/cms-content";
import { getPublicSiteSettings } from "@/lib/public-content";
import { getSiteConfig } from "@/lib/site-config";
import { HeroSearch } from "./hero-search";
import { HeroSlides } from "./hero-slides";

/** Repo asset only when CMS hero image is empty — not marketing copy. */
const FALLBACK_HERO_IMAGE = "/images/landing/hero-student.jpg";

export async function HeroSection() {
  const [settings, config] = await Promise.all([
    getPublicSiteSettings(),
    getSiteConfig(),
  ]);
  const showcase = parseHeroShowcase(settings.heroConfig);
  if (showcase.slides.length > 0) {
    return <HeroSlides showcase={showcase} />;
  }
  const hero = parseHeroMedia(settings.heroConfig);
  const siteName = config.settings.general.siteName?.trim() || "";
  const tagline =
    config.settings.general.tagline?.trim() || hero.subtitle || "";
  const headline = hero.headline || siteName;
  const demoVideoUrl = hero.demoVideoUrl;
  const useVideo = hero.mediaType === "video" && Boolean(demoVideoUrl);
  const heroImageUrl = useVideo
    ? undefined
    : hero.heroImageUrl || FALLBACK_HERO_IMAGE;
  if (!headline && !tagline && !heroImageUrl && !demoVideoUrl) {
    return null;
  }

  return (
    <HeroSearch
      kicker={hero.kicker}
      headline={headline}
      tagline={tagline}
      heroImageUrl={heroImageUrl}
      demoVideoUrl={demoVideoUrl}
      mediaType={hero.mediaType}
      searchPlaceholder={hero.searchPlaceholder}
      searchButtonLabel={hero.searchButtonLabel}
    />
  );
}
