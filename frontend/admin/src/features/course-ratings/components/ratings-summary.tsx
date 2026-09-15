import type { CourseRatingsSummary } from "../api";
import { RatingStars } from "./rating-stars";

function DistributionRow({
  label,
  value,
  max,
}: {
  label: string;
  value: number;
  max: number;
}) {
  const pct = max === 0 ? 0 : Math.round((value / max) * 100);
  return (
    <div className="flex items-center gap-2 text-[11px] leading-none">
      <span className="w-2.5 shrink-0 text-right tabular-nums text-muted-foreground">
        {label}
      </span>
      <div className="h-1 flex-1 overflow-hidden rounded-[2px] bg-muted">
        <div
          className="h-full rounded-[2px] bg-primary transition-[width]"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="w-5 shrink-0 text-right tabular-nums text-muted-foreground">
        {value}
      </span>
    </div>
  );
}

export function RatingsSummary({ data }: { data: CourseRatingsSummary }) {
  const peak = Math.max(...Object.values(data.distribution), 0);
  const hidden = data.hiddenCount ?? 0;

  return (
    <div className="flex shrink-0 flex-wrap items-stretch gap-3 rounded-md border border-border bg-card px-3 py-2.5 sm:gap-4 sm:px-4">
      <div className="flex min-w-[7.5rem] flex-col justify-center gap-1 border-border sm:border-r sm:pr-4">
        <span className="font-mono text-2xl font-semibold tabular-nums leading-none tracking-tight text-foreground">
          {data.average !== null ? data.average.toFixed(1) : "—"}
        </span>
        <RatingStars value={Math.round(data.average ?? 0)} size="md" />
        <p className="text-[11px] text-muted-foreground">
          <span className="tabular-nums text-foreground">{data.count}</span>{" "}
          published
          {hidden > 0 ? (
            <>
              {" · "}
              <span className="tabular-nums">{hidden}</span> hidden
            </>
          ) : null}
        </p>
      </div>

      <div className="flex min-w-[11rem] flex-1 flex-col justify-center gap-1">
        {(["5", "4", "3", "2", "1"] as const).map((key) => (
          <DistributionRow
            key={key}
            label={key}
            value={data.distribution[key]}
            max={peak}
          />
        ))}
      </div>
    </div>
  );
}
