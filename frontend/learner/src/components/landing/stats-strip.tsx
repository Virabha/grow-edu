import { getStats } from "@/lib/public-content";
import { catalogContainerClass } from "@/components/catalog/catalog-ui";
import { StatsStripGrid } from "./stats-strip-grid";

export async function StatsStrip() {
  const items = await getStats();

  if (items.length === 0) return null;

  return (
    <section
      className="relative border-y border-border bg-card"
      aria-label="Platform statistics"
    >
      <div className={catalogContainerClass}>
        <StatsStripGrid items={items} />
      </div>
    </section>
  );
}
