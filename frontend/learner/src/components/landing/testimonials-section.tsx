"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

const testimonials = [
  {
    name: "Aisha Verma",
    role: "JEE Advanced, 2024",
    quote:
      "The mentors didn't just teach the syllabus — they taught me how to think. Adaptive tests caught gaps I didn't even know I had.",
    avatar: "/images/landing/testimonial-1.jpg",
  },
  {
    name: "Rohan Iyer",
    role: "Product Manager, Bengaluru",
    quote:
      "I went from spreadsheets to shipping AI features in six months. The executive program is genuinely outcome-focused.",
    avatar: "/images/landing/testimonial-2.jpg",
  },
  {
    name: "Sneha Pillai",
    role: "IELTS 8.5 band",
    quote:
      "Small-batch live sessions. Real writing feedback on every essay — not generic templates. Best decision I made this year.",
    avatar: "/images/landing/testimonial-3.jpg",
  },
];

export function TestimonialsSection() {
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
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45 }}
          className="mx-auto mb-8 max-w-2xl text-center md:mb-9"
        >
          <div className="inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            <span className="font-display text-base italic text-primary">
              05
            </span>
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
        </motion.div>

        <div className="mx-auto grid max-w-5xl gap-3 md:grid-cols-3 md:items-end md:gap-4">
          {testimonials.map((t, i) => {
            const featured = i === 1;

            return (
              <motion.figure
                key={t.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.07 }}
                whileHover={{ y: featured ? -6 : -4 }}
                className={cn(
                  "group relative overflow-hidden rounded-2xl border p-4 transition-shadow duration-300 sm:p-5",
                  featured
                    ? "z-10 border-primary/40 bg-foreground text-background shadow-[0_20px_50px_-24px_rgba(28,25,23,0.55)] md:-translate-y-3 md:scale-[1.03]"
                    : "border-border/70 bg-card/90 backdrop-blur-sm hover:border-primary/35 hover:shadow-[0_16px_40px_-22px_rgba(28,25,23,0.2)]",
                  i === 0 && "md:rotate-[-0.6deg] md:hover:rotate-0",
                  i === 2 && "md:rotate-[0.6deg] md:hover:rotate-0",
                )}
              >
                <span
                  className={cn(
                    "pointer-events-none absolute -right-1 -top-3 font-display text-6xl font-bold leading-none",
                    featured ? "text-primary/20" : "text-primary/10",
                  )}
                  aria-hidden
                >
                  &ldquo;
                </span>

                <div
                  className={cn(
                    "absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100",
                    featured && "opacity-100",
                  )}
                  aria-hidden
                />

                <div className="relative flex items-center gap-2.5">
                  <span
                    className={cn(
                      "relative size-9 shrink-0 overflow-hidden rounded-full ring-2",
                      featured
                        ? "ring-primary/40"
                        : "ring-border/80 group-hover:ring-primary/30",
                    )}
                  >
                    <Image
                      src={t.avatar}
                      alt={t.name}
                      fill
                      className="object-cover"
                      sizes="36px"
                    />
                  </span>
                  <figcaption className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{t.name}</p>
                    <p
                      className={cn(
                        "truncate text-[11px]",
                        featured
                          ? "text-background/60"
                          : "text-muted-foreground",
                      )}
                    >
                      {t.role}
                    </p>
                  </figcaption>
                  <div className="flex shrink-0 items-center gap-px">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className="size-3 fill-primary text-primary"
                      />
                    ))}
                  </div>
                </div>

                <blockquote
                  className={cn(
                    "font-display relative mt-3 text-sm leading-snug sm:text-[15px]",
                    featured
                      ? "text-background/90"
                      : "text-foreground/90",
                    i === 0 || i === 2 ? "italic" : "font-medium",
                  )}
                >
                  &ldquo;{t.quote}&rdquo;
                </blockquote>

                <span
                  className={cn(
                    "absolute bottom-3 right-4 font-display text-[10px] font-semibold uppercase tracking-[0.2em]",
                    featured ? "text-primary/70" : "text-primary/40",
                  )}
                  aria-hidden
                >
                  0{i + 1}
                </span>
              </motion.figure>
            );
          })}
        </div>
      </div>
    </section>
  );
}
