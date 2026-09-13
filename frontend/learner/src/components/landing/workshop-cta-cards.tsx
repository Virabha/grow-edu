"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { WorkshopCtaBlock } from "@/lib/public-content";
import {
  catalogContainerClass,
  catalogRailClass,
  pressClass,
} from "@/components/catalog/catalog-ui";
import { cn } from "@/lib/utils";
import { SectionHeading } from "./section-heading";

export function WorkshopCtaCards({ block }: { block: WorkshopCtaBlock }) {
  const {
    learnerTitle,
    learnerPoints,
    learnerCtaText,
    learnerCtaLink,
    instructorTitle,
    instructorPoints,
    instructorCtaText,
    instructorCtaLink,
  } = block;

  return (
    <section className="bg-background py-5">
      <div className={catalogContainerClass}>
        <SectionHeading kicker="Join" title="Students and teachers" />
        <div className="grid gap-2 lg:grid-cols-2">
          <div
            className={cn(
              "rounded-md border border-border bg-card p-3",
              catalogRailClass.batch,
            )}
          >
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
              {learnerTitle}
            </p>
            <h3 className="mt-1 text-sm font-semibold">Start a batch this week</h3>
            <ul className="mt-3 space-y-1.5">
              {learnerPoints.map((p) => (
                <li key={p} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <Check className="mt-0.5 size-3.5 shrink-0 text-primary" />
                  {p}
                </li>
              ))}
            </ul>
            <Button
              size="sm"
              className={cn("mt-4 h-8 rounded-md px-3 font-medium", pressClass)}
              asChild
            >
              <Link href={learnerCtaLink}>{learnerCtaText}</Link>
            </Button>
          </div>

          <div
            className={cn(
              "rounded-md border border-border bg-card p-3",
              catalogRailClass.course,
            )}
          >
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
              {instructorTitle}
            </p>
            <h3 className="mt-1 text-sm font-semibold text-foreground">
              Teach on grotutor
            </h3>
            <ul className="mt-3 space-y-1.5">
              {instructorPoints.map((p) => (
                <li key={p} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <Check className="mt-0.5 size-3.5 shrink-0 text-code" />
                  {p}
                </li>
              ))}
            </ul>
            <Button
              size="sm"
              variant="outline"
              className={cn("mt-4 h-8 rounded-md px-3 font-medium", pressClass)}
              asChild
            >
              <Link href={instructorCtaLink}>{instructorCtaText}</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
