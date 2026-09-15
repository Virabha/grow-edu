import Image from "next/image";
import type { PublicTestimonial } from "@/lib/public-content";
import { letterMark } from "@/components/catalog/letter-mark";
import {
  catalogRailClass,
  letterTileClass,
} from "@/components/catalog/catalog-ui";
import { cn } from "@/lib/utils";

export function TestimonialsGrid({ items }: { items: PublicTestimonial[] }) {
  return (
    <div className="grid gap-2 lg:grid-cols-2">
      {items.map((t) => {
        const subtitle = [t.role, t.company, t.course].filter(Boolean).join(" · ");
        const score = Number(t.rating);
        return (
          <figure
            key={t.testimonialId}
            className={cn(
              "flex min-w-0 flex-col rounded-md border border-border bg-card px-3 py-2.5",
              catalogRailClass.instructor,
            )}
          >
            <div className="flex items-center gap-2.5">
              {t.avatarUrl ? (
                <span className="relative size-10 shrink-0 overflow-hidden rounded-md bg-muted">
                  <Image
                    src={t.avatarUrl}
                    alt=""
                    fill
                    className="object-cover"
                    sizes="40px"
                  />
                </span>
              ) : (
                <span className={letterTileClass}>{letterMark(t.name)}</span>
              )}
              <figcaption className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{t.name}</p>
                {subtitle ? (
                  <p className="truncate font-mono text-[11px] text-muted-foreground">
                    {subtitle}
                  </p>
                ) : null}
              </figcaption>
              {Number.isFinite(score) && score > 0 ? (
                <p className="shrink-0 font-mono text-[11px] text-muted-foreground">
                  {score.toFixed(1)}
                </p>
              ) : null}
            </div>
            <blockquote className="mt-2 text-sm text-foreground">
              {t.text}
            </blockquote>
          </figure>
        );
      })}
    </div>
  );
}
