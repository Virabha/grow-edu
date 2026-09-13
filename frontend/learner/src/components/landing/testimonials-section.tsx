import { getTestimonials } from "@/lib/public-content";
import { catalogContainerClass } from "@/components/catalog/catalog-ui";
import { TestimonialsGrid } from "./testimonials-grid";
import { SectionHeading } from "./section-heading";

export async function TestimonialsSection() {
  const testimonials = await getTestimonials();

  if (testimonials.length === 0) return null;

  return (
    <section className="bg-background py-5" aria-labelledby="testimonials-heading">
      <div className={catalogContainerClass}>
        <SectionHeading
          id="testimonials-heading"
          kicker="Notes"
          title="From campus"
        />
        <TestimonialsGrid items={testimonials} />
      </div>
    </section>
  );
}
