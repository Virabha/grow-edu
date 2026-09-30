"use client";

import * as React from "react";
import {
  catalogContainerClass,
  catalogHeaderGapClass,
} from "@/components/catalog/catalog-ui";
import { PageHeader } from "@/components/layout/page-header";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

interface PageLayoutProps {
  children: React.ReactNode;
  header: string;
  subtitle?: string;
  description?: string;
  headerContent?: React.ReactNode;
  actions?: React.ReactNode;
  back?: React.ReactNode;
  filters?: React.ReactNode;
  toolbar?: React.ReactNode;
  pagination?: React.ReactNode;
  footer?: React.ReactNode;
  contentRef?: React.Ref<HTMLDivElement>;
  className?: string;
  containerClassName?: string;
}

function PageLayout({
  children,
  header,
  subtitle,
  description,
  headerContent,
  actions,
  back,
  filters,
  toolbar,
  pagination,
  footer,
  contentRef,
  className,
  containerClassName,
}: PageLayoutProps) {
  const filterBar = filters ?? toolbar;
  const footerBar = pagination ?? footer;

  return (
    <div
      className={cn(
        "flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-background pb-[env(safe-area-inset-bottom,0px)]",
        containerClassName,
      )}
    >
      <div
        className={cn(
          catalogContainerClass,
          "shrink-0",
          headerContent ? "py-3" : "pt-4 pb-3 sm:pt-5",
        )}
      >
        {headerContent ?? (
          <PageHeader
            className={catalogHeaderGapClass}
            title={header}
            subtitle={subtitle}
            description={description}
            actions={actions}
            back={back}
          />
        )}
      </div>

      {filterBar ? (
        <div className="z-20 shrink-0 border-y border-border bg-background/95 backdrop-blur">
          <div className={catalogContainerClass}>{filterBar}</div>
        </div>
      ) : null}

      <ScrollArea
        className="h-0 min-h-0 flex-1 basis-0"
        viewportRef={contentRef}
      >
        <div
          className={cn(catalogContainerClass, "space-y-4 py-3 pb-6", className)}
        >
          {children}
        </div>
      </ScrollArea>

      {footerBar ? (
        <div className="z-20 shrink-0 bg-background">{footerBar}</div>
      ) : null}
    </div>
  );
}

export { PageLayout };
