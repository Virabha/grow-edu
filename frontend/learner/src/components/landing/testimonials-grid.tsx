"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PublicTestimonial } from "@/lib/public-content";

const FALLBACK_AVATARS = [
  "/images/landing/testimonial-1.jpg",
  "/images/landing/testimonial-2.jpg",
  "/images/landing/testimonial-3.jpg",
];

export function TestimonialsGrid({ items }: { items: PublicTestimonial[] }) {
  return (
    <div className="mx-auto grid max-w-5xl gap-3 md:grid-cols-3 md:items-end md:gap-4">
      {items.map((t, i) => {
        const featured = items.length > 1 && i === 1;
        const subtitle = [t.role, t.company].filter(Boolean).join(", ");
        const avatar: string =
          t.avatarUrl ||
          FALLBACK_AVATARS[i % FALLBACK_AVATARS.length] ||
          "/images/landing/testimonial-1.jpg";

        return (
          <motion.figure
            key={t.testimonialId}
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
              i % 3 === 0 && "md:rotate-[-0.6deg] md:hover:rotate-0",
              i % 3 === 2 && "md:rotate-[0.6deg] md:hover:rotate-0",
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
                  featured ? "ring-primary/40" : "ring-border/80 group-hover:ring-primary/30",
                )}
              >
                <Image src={avatar} alt={t.name} fill className="object-cover" sizes="36px" />
              </span>
              <figcaption className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{t.name}</p>
                {subtitle && (
                  <p
                    className={cn(
                      "truncate text-[11px]",
                      featured ? "text-background/60" : "text-muted-foreground",
                    )}
                  >
                    {subtitle}
                  </p>
                )}
              </figcaption>
              <div className="flex shrink-0 items-center gap-px">
                {Array.from({ length: Math.max(1, Math.min(5, t.rating || 5)) }).map((_, idx) => (
                  <Star key={idx} className="size-3 fill-primary text-primary" />
                ))}
              </div>
            </div>

            <blockquote
              className={cn(
                "font-display relative mt-3 text-sm leading-snug sm:text-[15px]",
                featured ? "text-background/90" : "text-foreground/90",
                featured ? "font-medium" : "italic",
              )}
            >
              &ldquo;{t.text}&rdquo;
            </blockquote>

            <span
              className={cn(
                "absolute bottom-3 right-4 font-display text-[10px] font-semibold uppercase tracking-[0.2em]",
                featured ? "text-primary/70" : "text-primary/40",
              )}
              aria-hidden
            >
              {String(i + 1).padStart(2, "0")}
            </span>
          </motion.figure>
        );
      })}
    </div>
  );
}
