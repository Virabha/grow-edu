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
    <header className={cn("flex flex-col gap-1", className)}>
      {back}
      {subtitle ? (
        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
          {subtitle}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <h1 className="min-w-0 flex-1 truncate text-lg font-semibold leading-tight tracking-tight text-foreground sm:text-xl">
          {title}
        </h1>
        {actions ? (
          <div className="ml-auto flex shrink-0 flex-wrap items-center justify-end gap-2">
            {actions}
          </div>
        ) : null}
      </div>

      {description ? (
        <p className="max-w-2xl text-pretty text-xs leading-relaxed text-muted-foreground sm:text-sm">
          {description}
        </p>
      ) : null}
    </header>
  );
}
