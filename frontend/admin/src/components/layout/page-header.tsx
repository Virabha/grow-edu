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

      <div className="flex flex-col gap-2 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between lg:gap-x-3 lg:gap-y-1">
        <h1 className="min-w-0 truncate text-lg font-semibold leading-tight tracking-tight text-foreground sm:text-xl lg:flex-1">
          {title}
        </h1>
        {description ? (
          <p className="max-w-2xl text-pretty text-xs leading-relaxed text-muted-foreground sm:text-sm lg:order-last lg:max-w-none lg:basis-full">
            {description}
          </p>
        ) : null}
        {actions ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2 max-lg:order-last lg:justify-end">
            {actions}
          </div>
        ) : null}
      </div>
    </header>
  );
}
