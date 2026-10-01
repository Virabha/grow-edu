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
import { getExploreTiles, getHomeSections } from "@/lib/public-content";
import { homeCopy } from "@/lib/home-copy";
import { landingSectionClass } from "./landing-section";
import { CopyHeading } from "./section-heading";

export async function ExploreSection() {
  const [tiles, sections] = await Promise.all([
    getExploreTiles(),
    getHomeSections(),
  ]);
  if (tiles.length === 0) return null;
  const copy = homeCopy(sections, "explore");

  return (
    <section
      className={landingSectionClass}
      aria-labelledby={copy.title ? "explore-heading" : undefined}
    >
      <div className={catalogContainerClass}>
        <CopyHeading id="explore-heading" copy={copy} />
        <div className={cn(catalogGridClass, "lg:grid-cols-3")}>
          {tiles.map((tile) => (
            <Link
              key={tile.href}
              href={tile.href}
              className={cn(
                catalogRowClass,
                catalogRailClass[tile.tone],
                pressClass,
              )}
            >
              {tile.mark ? <span className={letterTileClass}>{tile.mark}</span> : null}
              <div className="min-w-0 flex-1">
                {tile.title ? (
                  <p className="truncate text-sm font-medium text-foreground">
                    {tile.title}
                  </p>
                ) : null}
                {tile.detail ? (
                  <p className="font-mono text-[11px] text-muted-foreground">
                    {tile.detail}
                  </p>
                ) : null}
              </div>
              {tile.actionLabel ? (
                <span className={catalogActionClass}>{tile.actionLabel}</span>
              ) : null}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
