import { getWhyChooseUs, getHomeSections } from "@/lib/public-content";
import { homeCopy } from "@/lib/home-copy";
import { LandingSection } from "./landing-section";
import { CopyHeading } from "./section-heading";
import { WhyFeatures } from "./why-features";

export async function WhyGrotutor() {
  const [features, sections] = await Promise.all([
    getWhyChooseUs(),
    getHomeSections(),
  ]);
  if (features.length === 0) return null;
  const copy = homeCopy(sections, "why");

  return (
    <LandingSection labelledBy={copy.title ? "why-heading" : undefined}>
      <CopyHeading id="why-heading" copy={copy} />
      <WhyFeatures items={features} />
    </LandingSection>
  );
}
