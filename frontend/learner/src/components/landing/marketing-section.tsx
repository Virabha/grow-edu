import type { ReactNode } from "react";
import {
  catalogContainerClass,
  catalogSectionClass,
} from "@/components/catalog/catalog-ui";
import { cn } from "@/lib/utils";

export function MarketingSection({
  eyebrow,
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
  id,
}: {
  eyebrow?: string;
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  id?: string;
}) {
  const showHeader = Boolean(eyebrow || title || description || actions);
  const showAside = Boolean(description || actions);

  return (
    <section
      id={id}
      className={cn(catalogSectionClass, "border-b border-border", className)}
    >
      <div className={cn(catalogContainerClass, bodyClassName)}>
        {showHeader ? (
          <div
            className={cn(
              "mb-4 border-b border-border pb-3",
              showAside
                ? "flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-4"
                : undefined,
            )}
          >
            <div className="min-w-0">
              {eyebrow ? (
                <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                  {eyebrow}
                </p>
              ) : null}
              {title ? (
                <h2 className="mt-1 font-display text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                  {title}
                </h2>
              ) : null}
              {description && !actions ? (
                <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                  {description}
                </p>
              ) : null}
            </div>
            {actions ? (
              <div className="w-full shrink-0 sm:w-56 md:w-64">{actions}</div>
            ) : description ? (
              <p className="max-w-sm text-sm text-muted-foreground">
                {description}
              </p>
            ) : null}
          </div>
        ) : null}
        {children}
      </div>
    </section>
  );
}
