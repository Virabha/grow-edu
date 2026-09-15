"use client";

import { SecureImage } from "@/components/ui/secure-image";
import { letterMark } from "@/components/catalog/letter-mark";
import type { PublicTestimonial } from "@/lib/public-content";

function creditLine(item: PublicTestimonial) {
  return [item.role, item.company].filter(Boolean).join(" · ");
}

export function TestimonialCard({
  item,
  index = 0,
}: {
  item: PublicTestimonial;
  index?: number;
}) {
  const credit = creditLine(item);
  const course = item.course?.trim() || "";

  return (
    <figure
      className="quote-card relative flex h-full min-h-0 rounded-md px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
      style={{ animationDelay: `${(index % 4) * -1.15}s` }}
    >
      <div className="flex min-w-0 flex-1 flex-col">
        <blockquote
          title={item.text}
          className="line-clamp-3 font-display text-[13px] font-medium leading-snug tracking-tight text-foreground"
        >
          “{item.text}”
        </blockquote>
        <figcaption className="mt-2 flex items-center gap-2 border-t border-border/60 pt-2">
          <SecureImage
            src={item.avatarUrl ?? ""}
            alt={item.name}
            fallbackInitials={letterMark(item.name)}
            className="size-7 shrink-0 rounded-md"
          />
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold tracking-tight text-foreground">
              {item.name}
            </p>
            {credit ? (
              <p className="truncate text-[11px] text-muted-foreground">{credit}</p>
            ) : null}
            {course ? (
              <p className="mt-0.5 truncate font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                {course}
              </p>
            ) : null}
          </div>
        </figcaption>
      </div>
    </figure>
  );
}
