import { SecureImage } from "@/components/ui/secure-image";
import { letterMark } from "@/components/catalog/letter-mark";
import { catalogRailClass } from "@/components/catalog/catalog-ui";
import { cn } from "@/lib/utils";
import type { PublicTestimonial } from "@/lib/public-content";

function creditLine(item: PublicTestimonial) {
  return [item.role, item.company].filter(Boolean).join(" · ");
}

export function TestimonialCard({ item }: { item: PublicTestimonial }) {
  const credit = creditLine(item);
  const course = item.course?.trim() || "";

  return (
    <figure
      className={cn(
        "flex h-full min-h-[17.5rem] flex-col rounded-md border border-border bg-card px-5 py-5 sm:min-h-[19.5rem] sm:px-7 sm:py-6",
        catalogRailClass.instructor,
      )}
    >
      <span
        aria-hidden
        className="font-display text-[3.25rem] leading-[0.7] font-semibold text-foreground/18"
      >
        “
      </span>
      <blockquote className="mt-4 flex-1 font-display text-[1.2rem] leading-[1.28] font-medium tracking-tight text-foreground sm:text-[1.45rem] sm:leading-[1.26]">
        {item.text}
      </blockquote>
      <figcaption className="mt-6 flex items-center gap-3 border-t border-border pt-4">
        <SecureImage
          src={item.avatarUrl ?? ""}
          alt={item.name}
          fallbackInitials={letterMark(item.name)}
          className="size-14 shrink-0 rounded-md"
        />
        <div className="min-w-0">
          <p className="truncate text-base font-semibold tracking-tight text-foreground">
            {item.name}
          </p>
          {credit ? (
            <p className="mt-0.5 truncate text-sm text-muted-foreground">{credit}</p>
          ) : null}
          {course ? (
            <p className="mt-1 truncate font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
              {course}
            </p>
          ) : null}
        </div>
      </figcaption>
    </figure>
  );
}
