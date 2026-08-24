"use client";

import { Children, ReactNode, isValidElement } from "react";

import { PageFilters } from "@/components/layout/page-filters";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

interface PageLayoutProps {
  children: ReactNode;

  header?: string;

  description?: string;

  actions?: ReactNode;

  /** Sticky filter bar rendered below the header */

  filters?: ReactNode;

  className?: string;

  containerClassName?: string;

  enableTransition?: boolean;

  /** When false, children fill the viewport and manage their own scroll regions. */
  scrollable?: boolean;
}

function isPageFiltersElement(child: ReactNode): boolean {
  if (!isValidElement(child)) return false;

  const type = child.type as { displayName?: string; name?: string };

  return (
    child.type === PageFilters ||
    type.displayName === "PageFilters" ||
    type.name === "PageFilters"
  );
}

function partitionPageFilters(children: ReactNode): {
  inlineFilters: ReactNode[];

  content: ReactNode[];
} {
  const inlineFilters: ReactNode[] = [];

  const content: ReactNode[] = [];

  Children.forEach(children, (child) => {
    if (isPageFiltersElement(child)) {
      inlineFilters.push(child);
    } else {
      content.push(child);
    }
  });

  return { inlineFilters, content };
}

export function PageLayout({
  children,

  header,

  description,

  actions,

  filters,

  className,

  containerClassName,

  scrollable = true,
}: PageLayoutProps) {
  const hasHeader = header || description || actions;

  const { inlineFilters, content } = partitionPageFilters(children);

  const filterBar = (
    <>
      {filters}

      {inlineFilters}
    </>
  );

  const hasFilters = Boolean(filters) || inlineFilters.length > 0;

  return (
    <div
      className={cn(
        "flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-background font-sans w-full max-w-full",

        containerClassName,
      )}
    >
      {/* Page header — pinned above scroll region */}

      {hasHeader && (
        <div
          className={cn(
            "z-30 shrink-0 border-b border-border bg-background/95 backdrop-blur-sm py-2.5",

            /* Below lg, sidebar menu is fixed top-left — inset title row so it does not sit under the toggle */

            "pl-11 pr-3 sm:pl-12 sm:pr-4 md:pl-11 md:pr-5 lg:px-5",
          )}
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-x-3 sm:gap-y-2 md:items-center">
            <div
              className={cn(
                "min-w-0 flex-1 pr-1",
                header && description && "space-y-0.5",
              )}
            >
              {header && (
                <h1 className="font-display truncate text-lg font-medium tracking-tight text-foreground sm:text-xl md:text-2xl">
                  {header}
                </h1>
              )}

              {description && (
                <p className="text-pretty text-xs text-muted-foreground sm:text-sm">
                  {description}
                </p>
              )}
            </div>

            {actions && (
              <div className="flex min-w-0 w-full flex-wrap items-center gap-2 sm:w-auto sm:max-w-[min(100%,24rem)] sm:flex-initial sm:justify-end md:max-w-none">
                {actions}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Filter bar — pinned below header, outside scroll container */}

      {hasFilters && (
        <div className="z-20 shrink-0 border-b border-border bg-background/95 px-3 py-2 shadow-sm backdrop-blur-sm sm:px-4 md:px-5">
          {filterBar}
        </div>
      )}

      {scrollable ? (
        <ScrollArea className="min-h-0 flex-1">
          <div
            className={cn(
              "px-3 sm:px-4 md:px-5 py-2.5 space-y-2 sm:space-y-2.5 w-full max-w-full",
              className,
            )}
          >
            {content}
          </div>
        </ScrollArea>
      ) : (
        <div
          className={cn(
            "flex min-h-0 flex-1 flex-col overflow-hidden px-3 sm:px-4 md:px-5 py-2.5 w-full max-w-full",
            className,
          )}
        >
          {content}
        </div>
      )}
    </div>
  );
}
