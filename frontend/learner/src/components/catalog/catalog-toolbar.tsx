import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { catalogContainerClass } from "@/components/catalog/catalog-ui";

interface CatalogToolbarProps {
  leading?: ReactNode;
  trailing?: ReactNode;
  className?: string;
}

export function CatalogToolbar({
  leading,
  trailing,
  className,
}: CatalogToolbarProps) {
  return (
    <section
      className={cn(
        "border-b border-border/60 bg-background/95 backdrop-blur",
        className,
      )}
    >
      <div className={catalogContainerClass}>
        <div className="flex flex-col gap-1.5 py-1.5 sm:flex-row sm:items-center sm:gap-2 sm:py-2">
          {leading ? (
            <div className="flex min-h-9 min-w-0 items-center overflow-hidden sm:flex-1">
              {leading}
            </div>
          ) : null}
          {trailing ? (
            <div className="flex min-h-9 min-w-0 flex-wrap items-center gap-1.5 sm:flex-nowrap sm:shrink-0">
              {trailing}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
