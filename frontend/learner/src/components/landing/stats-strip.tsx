import { getStats, getHomeSections } from "@/lib/public-content";
import { homeCopy } from "@/lib/home-copy";
import { catalogContainerClass } from "@/components/catalog/catalog-ui";
import { StatsStripGrid } from "./stats-strip-grid";

export async function StatsStrip() {
  const [items, sections] = await Promise.all([getStats(), getHomeSections()]);
  if (items.length === 0) return null;
  const copy = homeCopy(sections, "stats");

  return (
    <section
      className="border-b border-border/30 bg-card"
      aria-label={copy.title || undefined}
    >
      <div className={catalogContainerClass}>
        <StatsStripGrid items={items} />
      </div>
    </section>
  );
}
