import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { ExploreTile } from "@/lib/public-content";
import { cn } from "@/lib/utils";
import type { HomeSectionProps } from "../home-data";
import { HomeHeading, HomeSection } from "../primitives";

const dotClass: Record<ExploreTile["tone"], string> = {
  batch: "bg-primary",
  course: "bg-code",
  neutral: "bg-muted-foreground",
};

export function HomeExplore({ data, copy }: HomeSectionProps) {
  if (data.explore.length === 0) return null;

  return (
    <HomeSection
      tone="tint"
      labelledBy={copy.title ? "explore-heading" : undefined}
      label={copy.kicker || undefined}
    >
      <HomeHeading id="explore-heading" copy={copy} />
      <ul className="border-t border-(--h-line)" data-reveal>
        {data.explore.map((tile) => (
          <li key={tile.href} className="border-b border-(--h-line)">
            <Link
              href={tile.href}
              className="group grid gap-x-8 gap-y-2 py-6 outline-none transition-colors hover:text-primary focus-visible:text-primary motion-reduce:transition-none md:grid-cols-12 md:items-center md:py-8"
            >
              <span className="h-mono flex items-center gap-3 text-muted-foreground md:col-span-1">
                <span className={cn("size-2 shrink-0 rounded-full", dotClass[tile.tone])} aria-hidden />
                {tile.mark}
              </span>
              <span className="h-display text-3xl md:col-span-5 md:text-4xl">{tile.title}</span>
              <span className="text-sm text-muted-foreground md:col-span-4">{tile.detail}</span>
              <span className="h-mono mt-2 inline-flex min-h-11 items-center gap-2 md:col-span-2 md:mt-0 md:justify-self-end">
                {tile.actionLabel}
                <ArrowUpRight
                  className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
                  aria-hidden
                />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </HomeSection>
  );
}
