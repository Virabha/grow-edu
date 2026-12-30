import { MarketingBriefGrid } from "@/components/landing/marketing-brief-grid";
import type { AboutValueItem } from "@/lib/cms-content";
import { getLucideIcon } from "@/lib/lucide-icons";
import type { PageChrome } from "@/lib/public-content";

function briefItems(items: AboutValueItem[]) {
  return items.map((item) => ({
    title: item.title,
    body: item.description,
    icon: item.iconName ? getLucideIcon(item.iconName) : undefined,
  }));
}

export function AboutTopics({
  values,
  offerings,
  chrome,
}: {
  values: AboutValueItem[];
  offerings: AboutValueItem[];
  chrome: PageChrome;
}) {
  return (
    <>
      {values.length > 0 ? (
        <MarketingBriefGrid
          id="about-values"
          className="scroll-mt-32"
          eyebrow={chrome.aboutValuesKicker || "What we stand for"}
          title={chrome.aboutValuesTitle || "Our core values"}
          items={briefItems(values)}
        />
      ) : null}
      {offerings.length > 0 ? (
        <MarketingBriefGrid
          id="about-offerings"
          className="scroll-mt-32"
          eyebrow={chrome.aboutOfferingsKicker || "Our services"}
          title={chrome.aboutOfferingsTitle || "What we offer"}
          items={briefItems(offerings)}
        />
      ) : null}
    </>
  );
}
