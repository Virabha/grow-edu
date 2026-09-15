import type { StatItem } from "@/lib/public-content";

export function StatsStripGrid({ items }: { items: StatItem[] }) {
  return (
    <div className="grid grid-cols-2 divide-x divide-border sm:grid-cols-4">
      {items.map(({ value, suffix, label }, i) => (
        <div
          key={`${label}-${i}`}
          className="flex flex-col items-start gap-0.5 px-3 py-3.5 first:pl-0 last:pr-0 sm:px-5 sm:py-4"
        >
          <span className="font-mono text-xl font-medium leading-none tracking-tight text-foreground sm:text-2xl">
            {value}
            <span className="text-primary">{suffix}</span>
          </span>
          <p className="mt-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
            {label}
          </p>
        </div>
      ))}
    </div>
  );
}
