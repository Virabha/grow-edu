import type { ReactNode } from "react";
import Link from "next/link";
import { catalogContainerClass } from "@/components/catalog/catalog-ui";
import { SubjectArt, type SubjectKind } from "@/components/home/course-cover";
import { cn } from "@/lib/utils";

export type MarketingHeroAction = {
  href: string;
  label: string;
  external?: boolean;
};

type HeroTone = "blue" | "ink" | "yellow" | "pink" | "lime";

const TONES: Record<HeroTone, { section: string; eyebrow: string; primary: string; secondary: string }> = {
  blue: {
    section: "bg-(--h-blue) text-white",
    eyebrow: "text-(--h-accent)",
    primary: "bg-(--h-accent) text-(--h-night) hover:bg-white focus-visible:ring-white",
    secondary: "border-white/60 hover:border-white focus-visible:ring-white",
  },
  ink: {
    section: "bg-(--h-ink) text-white",
    eyebrow: "text-(--h-accent)",
    primary: "bg-(--h-accent) text-(--h-night) hover:bg-white focus-visible:ring-white",
    secondary: "border-white/60 hover:border-white focus-visible:ring-white",
  },
  yellow: {
    section: "bg-(--h-accent) text-(--h-night)",
    eyebrow: "",
    primary: "bg-(--h-night) text-white hover:bg-(--h-blue) focus-visible:ring-(--h-night)",
    secondary: "border-(--h-night)/60 hover:border-(--h-night) focus-visible:ring-(--h-night)",
  },
  pink: {
    section: "bg-(--h-pink) text-(--h-night)",
    eyebrow: "",
    primary: "bg-(--h-night) text-white hover:bg-(--h-blue) focus-visible:ring-(--h-night)",
    secondary: "border-(--h-night)/60 hover:border-(--h-night) focus-visible:ring-(--h-night)",
  },
  lime: {
    section: "bg-(--h-lime) text-(--h-night)",
    eyebrow: "",
    primary: "bg-(--h-night) text-white hover:bg-(--h-blue) focus-visible:ring-(--h-night)",
    secondary: "border-(--h-night)/60 hover:border-(--h-night) focus-visible:ring-(--h-night)",
  },
};

const ART_POSITIONS = [
  "right-[2%] top-4 w-24 sm:top-1/2 sm:w-40 sm:-translate-y-1/2 lg:right-[9%] lg:w-64",
  "right-[31%] top-[8%] hidden w-24 -rotate-12 lg:block",
  "right-[1%] bottom-[4%] hidden w-28 rotate-12 lg:block",
];

const actionClass =
  "inline-flex min-h-11 items-center justify-center rounded-[12px] px-5 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 motion-reduce:transition-none";

function HeroAction({ action, className }: { action: MarketingHeroAction; className: string }) {
  return (
    <Link
      href={action.href}
      target={action.external ? "_blank" : undefined}
      rel={action.external ? "noopener noreferrer" : undefined}
      className={cn(actionClass, className)}
    >
      {action.label}
    </Link>
  );
}

export function MarketingHero({
  eyebrow,
  title,
  subtitle,
  tone = "blue",
  art = [],
  primaryAction,
  secondaryAction,
  headingId = "marketing-hero-heading",
  search,
  children,
}: {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: string;
  tone?: HeroTone;
  art?: SubjectKind[];
  primaryAction?: MarketingHeroAction;
  secondaryAction?: MarketingHeroAction;
  headingId?: string;
  search?: ReactNode;
  children?: ReactNode;
}) {
  const styles = TONES[tone];

  return (
    <section className={cn("relative isolate shrink-0 overflow-hidden", styles.section)} aria-labelledby={headingId}>
      {art.slice(0, ART_POSITIONS.length).map((kind, index) => (
        <div key={kind} className={cn("absolute -z-10", ART_POSITIONS[index])} aria-hidden>
          <SubjectArt
            kind={kind}
            sizes={index === 0 ? "(min-width: 1024px) 16rem, 10rem" : "7rem"}
            className="h-bob h-auto w-full"
          />
        </div>
      ))}
      <div className={cn(catalogContainerClass, "py-7 md:py-10 lg:py-12")}>
        <div className={cn("min-w-0", art.length > 0 ? "max-w-[72%] sm:max-w-[68%] lg:max-w-[60%]" : "max-w-4xl")}>
          {eyebrow ? <p className={cn("mb-2 text-sm font-semibold", styles.eyebrow)}>{eyebrow}</p> : null}
          <h1 id={headingId} className="h-display h-poster text-[clamp(2.25rem,5.6vw,4.75rem)] break-words">
            {title}
          </h1>
        </div>
        <div className="max-w-xl">
          {subtitle ? <p className="mt-4 text-base leading-relaxed opacity-90 md:text-lg">{subtitle}</p> : null}
          {search ? <div className="mt-5">{search}</div> : null}
          {primaryAction || secondaryAction ? (
            <div className="mt-5 flex flex-wrap gap-2.5">
              {primaryAction ? <HeroAction action={primaryAction} className={styles.primary} /> : null}
              {secondaryAction ? (
                <HeroAction action={secondaryAction} className={cn("border-2", styles.secondary)} />
              ) : null}
            </div>
          ) : null}
          {children}
        </div>
      </div>
    </section>
  );
}
