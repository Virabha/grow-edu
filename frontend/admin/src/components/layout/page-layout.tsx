"use client";

import { Children, ReactNode, isValidElement } from "react";

import { PageFilters } from "@/components/layout/page-filters";
import { PageHeader } from "@/components/layout/page-header";
import { cn } from "@/lib/utils";

interface PageLayoutProps {
  children: ReactNode;
  header?: string;
  subtitle?: string;
  description?: string;
  actions?: ReactNode;
  back?: ReactNode;
  filters?: ReactNode;
  toolbar?: ReactNode;
  pagination?: ReactNode;
  footer?: ReactNode;
  contentRef?: React.Ref<HTMLDivElement>;
  className?: string;
  containerClassName?: string;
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
  subtitle,
  description,
  actions,
  back,
  filters,
  toolbar,
  pagination,
  footer,
  contentRef,
  className,
  containerClassName,
  scrollable = true,
}: PageLayoutProps) {
  const hasHeader = Boolean(header || subtitle || description || actions || back);
  const { inlineFilters, content } = partitionPageFilters(children);
  const filterBar = filters ?? toolbar ?? (inlineFilters.length > 0 ? inlineFilters : null);
  const footerBar = pagination ?? footer;

  return (
    <div
      className={cn(
        "flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-background",
        containerClassName,
      )}
    >
      {hasHeader ? (
        <div className="z-30 shrink-0 border-b border-border bg-background/95 py-2.5 pl-11 pr-3 backdrop-blur-sm sm:pl-12 sm:pr-4 md:pl-11 md:pr-5 lg:px-5">
          <PageHeader
            title={header ?? ""}
            subtitle={subtitle}
            description={description}
            actions={actions}
            back={back}
          />
        </div>
      ) : null}

      {filterBar ? (
        <div className="z-20 w-full min-w-0 shrink-0 border-b border-border bg-background/95 px-3 py-2 backdrop-blur-sm sm:px-4 md:px-5">
          <div className="w-full min-w-0 max-w-none">{filterBar}</div>
        </div>
      ) : null}

      {scrollable ? (
        <div
          ref={contentRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
        >
          <div
            className={cn(
              "w-full max-w-full space-y-2.5 px-3 py-2.5 sm:px-4 md:px-5",
              className,
            )}
          >
            {content}
          </div>
        </div>
      ) : (
        <div
          ref={contentRef}
          className={cn(
            "flex min-h-0 flex-1 flex-col overflow-hidden px-3 py-2.5 sm:px-4 md:px-5",
            className,
          )}
        >
          {content}
        </div>
      )}

      {footerBar ? (
        <div className="z-20 shrink-0 bg-background">{footerBar}</div>
      ) : null}
    </div>
  );
}
