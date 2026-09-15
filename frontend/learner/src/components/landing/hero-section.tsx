import { parseHeroMedia } from "@/lib/cms-content";
import { getPublicSiteSettings } from "@/lib/public-content";
import { getSiteConfig } from "@/lib/site-config";
import { HeroSearch } from "./hero-search";

export async function HeroSection() {
  const [settings, config] = await Promise.all([
    getPublicSiteSettings(),
    getSiteConfig(),
  ]);
  const hero = parseHeroMedia(settings.heroConfig);
  const siteName = config.settings.general.siteName?.trim() || "";
  const tagline =
    config.settings.general.tagline?.trim() || hero.subtitle || "";
  const headline = hero.headline || siteName;
  if (!headline && !tagline && !hero.heroImageUrl && !hero.demoVideoUrl) {
    return null;
  }

  return (
    <HeroSearch
      headline={headline}
      tagline={tagline}
      heroImageUrl={hero.heroImageUrl}
      demoVideoUrl={hero.demoVideoUrl}
      mediaType={hero.mediaType}
      searchPlaceholder={hero.searchPlaceholder}
      searchButtonLabel={hero.searchButtonLabel}
    />
  );
}
