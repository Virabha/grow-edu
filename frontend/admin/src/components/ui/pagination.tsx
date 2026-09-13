"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
  showPageNumbers?: boolean;
  disabled?: boolean;
}

export interface PaginationBarProps extends PaginationProps {
  totalItems?: number;
  itemLabel?: string;
}

function getPageNumbers(
  currentPage: number,
  totalPages: number,
): (number | "ellipsis")[] {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  if (currentPage <= 3) {
    return [1, 2, 3, 4, "ellipsis", totalPages];
  }
  if (currentPage >= totalPages - 2) {
    return [
      1,
      "ellipsis",
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }
  return [
    1,
    "ellipsis",
    currentPage - 1,
    currentPage,
    currentPage + 1,
    "ellipsis",
    totalPages,
  ];
}

function handleNavKey(
  event: React.KeyboardEvent<HTMLElement>,
  currentPage: number,
  totalPages: number,
  onPageChange: (page: number) => void,
  disabled: boolean,
) {
  if (disabled) return;
  if (event.key === "ArrowLeft" && currentPage > 1) {
    event.preventDefault();
    onPageChange(currentPage - 1);
  }
  if (event.key === "ArrowRight" && currentPage < totalPages) {
    event.preventDefault();
    onPageChange(currentPage + 1);
  }
  if (event.key === "Home") {
    event.preventDefault();
    onPageChange(1);
  }
  if (event.key === "End") {
    event.preventDefault();
    onPageChange(totalPages);
  }
}

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  className,
  showPageNumbers = true,
  disabled = false,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const pageNumbers = getPageNumbers(currentPage, totalPages);

  return (
    <nav
      role="navigation"
      aria-label="Pagination"
      className={cn("flex flex-wrap items-center justify-center gap-1", className)}
      onKeyDown={(event) =>
        handleNavKey(event, currentPage, totalPages, onPageChange, disabled)
      }
    >
      <Button
        variant="outline"
        size="sm"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={disabled || currentPage === 1}
        className="h-8 gap-1 rounded-md px-2.5"
        aria-label="Previous page"
      >
        <ChevronLeft className="size-4" />
        <span className="hidden sm:inline">Previous</span>
      </Button>
      {showPageNumbers ? (
        <div className="flex items-center gap-1">
          {pageNumbers.map((page, index) => {
            if (page === "ellipsis") {
              return (
                <span
                  key={`ellipsis-${index}`}
                  className="px-1.5 font-mono text-xs text-muted-foreground"
                  aria-hidden="true"
                >
                  …
                </span>
              );
            }
            const active = currentPage === page;
            return (
              <Button
                key={page}
                variant={active ? "default" : "outline"}
                size="sm"
                onClick={() => onPageChange(page)}
                disabled={disabled}
                className="h-8 min-w-8 rounded-md px-2 font-mono text-xs tabular-nums"
                aria-label={`Page ${page}`}
                aria-current={active ? "page" : undefined}
              >
                {page}
              </Button>
            );
          })}
        </div>
      ) : (
        <p className="px-2 font-mono text-xs tabular-nums text-muted-foreground">
          <span className="text-foreground">{currentPage}</span>
          <span aria-hidden> / </span>
          <span className="sr-only"> of </span>
          {totalPages}
        </p>
      )}
      <Button
        variant="outline"
        size="sm"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={disabled || currentPage === totalPages}
        className="h-8 gap-1 rounded-md px-2.5"
        aria-label="Next page"
      >
        <span className="hidden sm:inline">Next</span>
        <ChevronRight className="size-4" />
      </Button>
    </nav>
  );
}

export function PaginationBar({
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  itemLabel = "items",
  disabled = false,
  className,
  showPageNumbers = true,
}: PaginationBarProps) {
  const showSummary = totalItems !== undefined;
  const showControls = totalPages > 1;

  if (!showSummary && !showControls) return null;

  return (
    <div
      className={cn(
        "flex shrink-0 flex-col gap-2 border-t border-border bg-card px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:justify-between sm:px-4",
        className,
      )}
    >
      {showSummary ? (
        <p className="font-mono text-[11px] tabular-nums text-muted-foreground">
          <span className="text-foreground">{totalItems}</span> {itemLabel}
          {showControls ? (
            <>
              {" · "}page{" "}
              <span className="text-foreground">{currentPage}</span> of{" "}
              <span className="text-foreground">{totalPages}</span>
            </>
          ) : null}
        </p>
      ) : (
        <p className="font-mono text-[11px] tabular-nums text-muted-foreground">
          Page <span className="text-foreground">{currentPage}</span> of{" "}
          <span className="text-foreground">{totalPages}</span>
        </p>
      )}
      {showControls ? (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={onPageChange}
          showPageNumbers={showPageNumbers}
          disabled={disabled}
        />
      ) : null}
    </div>
  );
}
