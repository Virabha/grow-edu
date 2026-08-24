"use client";

import { Children, ReactNode } from "react";
import { ListFilter, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface PageFiltersProps {
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  children?: ReactNode;
  /** Number of active extra filters, shown on the Filters button. */
  activeCount?: number;
  className?: string;
}

export function PageFilters({
  search,
  onSearchChange,
  searchPlaceholder = "Search...",
  children,
  activeCount = 0,
  className,
}: PageFiltersProps) {
  const extras = Children.toArray(children).filter(Boolean);
  const wrapExtras = extras.length > 1;

  return (
    <div
      className={cn(
        "flex w-full items-center gap-2",
        className,
      )}
    >
      {onSearchChange !== undefined && (
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={searchPlaceholder}
            value={search ?? ""}
            onChange={(e) => onSearchChange(e.target.value)}
            className="h-8 w-full pl-8 text-xs"
          />
        </div>
      )}

      {extras.length === 0 ? null : wrapExtras ? (
        <Popover>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 shrink-0 gap-1.5"
            >
              <ListFilter className="size-3.5" />
              Filters
              {activeCount > 0 && (
                <span className="rounded-full bg-primary px-1.5 text-[10px] font-semibold text-primary-foreground">
                  {activeCount}
                </span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 space-y-2.5 p-3">
            {extras.map((child, index) => (
              <div key={index} className="w-full [&>*]:w-full">
                {child}
              </div>
            ))}
          </PopoverContent>
        </Popover>
      ) : (
        <div className="w-[160px] shrink-0 [&>*]:w-full">{extras}</div>
      )}
    </div>
  );
}

PageFilters.displayName = "PageFilters";
