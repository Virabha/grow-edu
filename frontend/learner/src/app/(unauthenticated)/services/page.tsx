import { getPageChrome } from "@/lib/public-content";
import { landingMetadata } from "@/lib/landing-meta";
import { ServicesView } from "@/features/services/components/services-view";

export async function generateMetadata() {
  const chrome = await getPageChrome();
  return landingMetadata({
    title: chrome.servicesTitle,
    description: chrome.servicesSubtitle,
  });
}

export default async function ServicesPage() {
  const chrome = await getPageChrome();
  return <ServicesView chrome={chrome} />;
}
