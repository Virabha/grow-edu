import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  subtitle,
  description,
  actions,
  back,
  className,
}: {
  title: React.ReactNode;
  subtitle?: string;
  description?: string;
  actions?: React.ReactNode;
  back?: React.ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between",
        className,
      )}
    >
      <div className="min-w-0 max-w-2xl space-y-1">
        {back}
        {subtitle ? (
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
            {subtitle}
          </p>
        ) : null}
        <h1 className="truncate text-lg font-semibold leading-tight tracking-tight text-foreground sm:text-xl">
          {title}
        </h1>
        {description ? (
          <p className="text-pretty text-xs leading-relaxed text-muted-foreground sm:text-sm">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
          {actions}
        </div>
      ) : null}
    </header>
  );
}
