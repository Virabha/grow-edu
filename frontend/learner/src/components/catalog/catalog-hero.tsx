import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { catalogContainerClass } from "@/components/catalog/catalog-ui";

interface CatalogHeroProps {
  eyebrow?: string;
  title?: ReactNode;
  subtitle?: string;
  actions?: ReactNode;
  className?: string;
}

export function CatalogHero({
  eyebrow,
  title,
  subtitle,
  actions,
  className,
}: CatalogHeroProps) {
  return (
    <section className={cn("border-b border-border bg-card py-4", className)}>
      <div className={catalogContainerClass}>
        {eyebrow ? (
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
            {eyebrow}
          </p>
        ) : null}
        {title ? (
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            {title}
          </h1>
        ) : null}
        {subtitle ? (
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            {subtitle}
          </p>
        ) : null}
        {actions ? (
          <div className="mt-3 flex flex-wrap gap-2">{actions}</div>
        ) : null}
      </div>
    </section>
  );
}
