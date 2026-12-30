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
      className={cn(catalogSectionClass, className)}
    >
      <div className={cn(catalogContainerClass, bodyClassName)}>
        {showHeader ? (
          <div
            className={cn(
              "mb-5",
              showAside
                ? "flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-4"
                : undefined,
            )}
          >
            <div className="min-w-0">
              {eyebrow ? (
                <p className="mb-1 text-sm font-semibold text-primary">
                  {eyebrow}
                </p>
              ) : null}
              {title ? (
                <h2 className="h-display text-3xl text-foreground md:text-5xl">
                  {title}
                </h2>
              ) : null}
            </div>
            {actions ? (
              <div className="w-full min-w-0 shrink-0 sm:min-w-[16rem] sm:w-80 lg:w-96 lg:max-w-2xl">
                {actions}
              </div>
            ) : description ? (
              <p className="max-w-sm text-base text-muted-foreground">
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
