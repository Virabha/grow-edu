import { parseAboutContent } from "@/lib/cms-content";
import {
  getPageChrome,
  getPublicInstructors,
  getPublicSiteSettings,
} from "@/lib/public-content";
import { landingMetadata } from "@/lib/landing-meta";
import { AboutView } from "@/features/about-us/components/about-view";

export async function generateMetadata() {
  const settings = await getPublicSiteSettings();
  const about = parseAboutContent(settings);
  return landingMetadata({
    title: about.hero.title,
    description: about.hero.subtitle,
  });
}

export default async function AboutUsPage() {
  const [settings, instructors, chrome] = await Promise.all([
    getPublicSiteSettings(),
    getPublicInstructors(),
    getPageChrome(),
  ]);
  const about = parseAboutContent(settings);

  return <AboutView about={about} instructors={instructors} chrome={chrome} />;
}
