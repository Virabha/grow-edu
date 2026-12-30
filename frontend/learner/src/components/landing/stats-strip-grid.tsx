import type { StatItem } from "@/lib/public-content";

export function StatsStripGrid({ items }: { items: StatItem[] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-5 py-6 sm:grid-cols-4 md:py-8">
      {items.map(({ value, suffix, label }, index) => (
        <div key={`${label}-${index}`} className="flex flex-col-reverse gap-1">
          <dt className="text-sm font-semibold">{label}</dt>
          <dd className="h-display text-4xl md:text-5xl">
            {value}
            {suffix}
          </dd>
        </div>
      ))}
    </dl>
  );
}
