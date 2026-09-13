"use client";

import { Children, ReactNode } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface PageFiltersProps {
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  children?: ReactNode;
  /** Kept for call-site compatibility; unused now that filters are inline. */
  activeCount?: number;
  className?: string;
}

export function PageFilters({
  search,
  onSearchChange,
  searchPlaceholder = "Search...",
  children,
  className,
}: PageFiltersProps) {
  const extras = Children.toArray(children).filter(Boolean);

  return (
    <div
      className={cn(
        "flex w-full flex-wrap items-center gap-2",
        className,
      )}
    >
      {onSearchChange !== undefined && (
        <div className="relative min-w-[12rem] flex-1 basis-[14rem]">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={searchPlaceholder}
            value={search ?? ""}
            onChange={(e) => onSearchChange(e.target.value)}
            className="h-8 w-full pl-8 text-xs"
          />
        </div>
      )}

      {extras.map((child, index) => (
        <div
          key={index}
          className="min-w-[8.5rem] shrink-0 grow-0 basis-[9.5rem] [&>*]:w-full"
        >
          {child}
        </div>
      ))}
    </div>
  );
}

PageFilters.displayName = "PageFilters";
