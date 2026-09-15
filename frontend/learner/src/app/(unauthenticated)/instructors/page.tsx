import { getPageChrome } from "@/lib/public-content";
import { landingMetadata } from "@/lib/landing-meta";
import { InstructorsView } from "@/features/instructors/components/instructors-view";

export async function generateMetadata() {
  const chrome = await getPageChrome();
  return landingMetadata({
    title: chrome.instructorsTitle,
    description: chrome.instructorsSubtitle,
  });
}

export default async function InstructorsPage() {
  const chrome = await getPageChrome();
  return <InstructorsView chrome={chrome} />;
}
