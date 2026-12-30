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
    <header className={cn("flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between", className)}>
      <div className="min-w-0 max-w-2xl space-y-1">
        {back}
        {subtitle ? (
          <p className="text-sm font-semibold text-primary">
            {subtitle}
          </p>
        ) : null}
        <h1 className="h-display text-3xl text-foreground md:text-4xl">
          {title}
        </h1>
        {description ? (
          <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">{actions}</div>
      ) : null}
    </header>
  );
}
