import Link from "next/link";
import { Check } from "lucide-react";
import type { WorkshopCtaBlock } from "@/lib/public-content";
import {
  catalogContainerClass,
  catalogRailClass,
  pressClass,
} from "@/components/catalog/catalog-ui";
import { cn } from "@/lib/utils";
import { landingSectionClass } from "./landing-section";
import { SectionHeading } from "./section-heading";

function CtaCard({
  kicker,
  title,
  points,
  href,
  cta,
  tone,
}: {
  kicker: string;
  title: string;
  points: string[];
  href: string;
  cta: string;
  tone: "batch" | "course";
}) {
  if (points.length === 0 && !title && !cta) return null;
  return (
    <div
      className={cn(
        "flex flex-col rounded-md border border-border bg-card p-3",
        catalogRailClass[tone],
      )}
    >
      {kicker ? (
        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
          {kicker}
        </p>
      ) : null}
      {title ? <h3 className="mt-1 text-sm font-semibold">{title}</h3> : null}
      {points.length > 0 ? (
        <ul className="mt-3 space-y-1.5">
          {points.map((p) => (
            <li key={p} className="flex items-start gap-2 text-sm text-muted-foreground">
              <Check className="mt-0.5 size-3.5 shrink-0 text-primary" />
              {p}
            </li>
          ))}
        </ul>
      ) : null}
      {cta && href ? (
        <Link
          href={href}
          className={cn(
            "mt-4 inline-flex h-8 w-fit items-center rounded-md px-3 text-sm font-medium",
            tone === "batch"
              ? "bg-primary text-primary-foreground hover:opacity-90"
              : "border border-border hover:bg-muted",
            pressClass,
          )}
        >
          {cta}
        </Link>
      ) : null}
    </div>
  );
}

export function WorkshopCtaCards({ block }: { block: WorkshopCtaBlock }) {
  return (
    <section className={landingSectionClass}>
      <div className={catalogContainerClass}>
        <SectionHeading
          kicker={block.headingKicker || undefined}
          title={block.heading || undefined}
          description={block.subheading || undefined}
          align="center"
          size="marketing"
        />
        <div className="grid gap-5 lg:grid-cols-2">
          <CtaCard
            kicker={block.instructorKicker}
            title={block.instructorTitle}
            points={block.instructorPoints}
            href={block.instructorCtaLink}
            cta={block.instructorCtaText}
            tone="course"
          />
          <CtaCard
            kicker={block.learnerKicker}
            title={block.learnerTitle}
            points={block.learnerPoints}
            href={block.learnerCtaLink}
            cta={block.learnerCtaText}
            tone="batch"
          />
        </div>
      </div>
    </section>
  );
}
