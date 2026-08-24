import { getStats } from "@/lib/public-content";
import { StatsStripGrid } from "./stats-strip-grid";

export async function StatsStrip() {
  const items = await getStats();

  if (items.length === 0) return null;

  return (
    <section
      className="relative border-y border-border/70 bg-card"
      aria-label="Platform statistics"
    >
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <StatsStripGrid items={items} />
      </div>
    </section>
  );
}
