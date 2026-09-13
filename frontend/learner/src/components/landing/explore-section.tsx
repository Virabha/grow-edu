import Link from "next/link";
import {
  catalogActionClass,
  catalogContainerClass,
  catalogGridClass,
  catalogRailClass,
  catalogRowClass,
  letterTileClass,
  pressClass,
} from "@/components/catalog/catalog-ui";
import { cn } from "@/lib/utils";
import { SectionHeading } from "./section-heading";

const TILES = [
  {
    href: "/batches",
    mark: "EX",
    title: "Exams / batches",
    detail: "Live timetable",
    tone: "batch" as const,
  },
  {
    href: "/courses",
    mark: "CR",
    title: "Career / courses",
    detail: "Recorded library",
    tone: "course" as const,
  },
  {
    href: "/coding",
    mark: "CD",
    title: "Coding tests",
    detail: "Problem set",
    tone: "neutral" as const,
  },
];

export function ExploreSection() {
  return (
    <section className="bg-background py-5" aria-labelledby="explore-heading">
      <div className={catalogContainerClass}>
        <SectionHeading
          id="explore-heading"
          kicker="Start"
          title="Explore"
        />
        <div className={cn(catalogGridClass, "lg:grid-cols-3")}>
          {TILES.map((tile) => (
            <Link
              key={tile.href}
              href={tile.href}
              className={cn(
                catalogRowClass,
                catalogRailClass[tile.tone],
                pressClass,
              )}
            >
              <span className={letterTileClass}>{tile.mark}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">
                  {tile.title}
                </p>
                <p className="font-mono text-[11px] text-muted-foreground">
                  {tile.detail}
                </p>
              </div>
              <span className={catalogActionClass}>Open</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
