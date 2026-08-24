import { getTestimonials } from "@/lib/public-content";
import { TestimonialsGrid } from "./testimonials-grid";

export async function TestimonialsSection() {
  const testimonials = await getTestimonials();

  if (testimonials.length === 0) return null;

  return (
    <section
      className="relative overflow-hidden bg-muted/30 py-12 md:py-14"
      aria-labelledby="testimonials-heading"
    >
      <div
        className="pointer-events-none absolute -left-24 top-1/4 size-72 rounded-full bg-primary/10 blur-3xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -right-16 bottom-0 size-64 rounded-full bg-primary/5 blur-3xl"
        aria-hidden
      />

      <div className="relative container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-8 max-w-2xl text-center md:mb-9">
          <div className="inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            <span className="font-display text-base italic text-primary">05</span>
            <span className="inline-block h-px w-8 bg-border" />
            Letters from learners
            <span className="inline-block h-px w-8 bg-border" />
          </div>
          <h2
            id="testimonials-heading"
            className="font-display mt-4 text-3xl font-medium leading-[1.1] tracking-tight text-foreground sm:text-4xl"
          >
            Read what they had <em className="text-primary">to say.</em>
          </h2>
        </div>

        <TestimonialsGrid items={testimonials} />
      </div>
    </section>
  );
}
