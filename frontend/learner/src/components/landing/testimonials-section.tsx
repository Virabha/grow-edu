import { getTestimonials, getHomeSections } from "@/lib/public-content";
import { homeCopy } from "@/lib/home-copy";
import { LandingSection } from "./landing-section";
import { TestimonialsCarousel } from "./testimonials-carousel";
import { CopyHeading } from "./section-heading";

export async function TestimonialsSection() {
  const [testimonials, sections] = await Promise.all([
    getTestimonials(),
    getHomeSections(),
  ]);
  if (testimonials.length === 0) return null;
  const copy = homeCopy(sections, "testimonials");

  return (
    <LandingSection labelledBy={copy.title ? "testimonials-heading" : undefined}>
      <CopyHeading id="testimonials-heading" copy={copy} />
      <TestimonialsCarousel items={testimonials} />
    </LandingSection>
  );
}
