import { getFaqs, getHomeSections } from "@/lib/public-content";
import { homeCopy } from "@/lib/home-copy";
import { LandingSection } from "./landing-section";
import { CopyHeading } from "./section-heading";
import { FaqList } from "./faq-list";

export async function FaqSection() {
  const [faqs, sections] = await Promise.all([getFaqs(), getHomeSections()]);
  if (faqs.length === 0) return null;
  const copy = homeCopy(sections, "faq");

  return (
    <LandingSection labelledBy={copy.title ? "faq-heading" : undefined}>
      <CopyHeading id="faq-heading" copy={copy} align="center" />
      <FaqList faqs={faqs} />
    </LandingSection>
  );
}
