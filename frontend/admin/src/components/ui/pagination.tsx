"use client";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ChevronLeft, ChevronRight } from "lucide-react";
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

function getPageNumbers(currentPage: number, totalPages: number): (number | "ellipsis")[] {
  const pages: (number | "ellipsis")[] = [];
  const maxVisible = 5;

  if (totalPages <= maxVisible) {
    for (let i = 1; i <= totalPages; i++) {
      pages.push(i);
    }
    return pages;
  }

  if (currentPage <= 3) {
    for (let i = 1; i <= 4; i++) {
      pages.push(i);
    }
    pages.push("ellipsis");
    pages.push(totalPages);
    return pages;
  }

  if (currentPage >= totalPages - 2) {
    pages.push(1);
    pages.push("ellipsis");
    for (let i = totalPages - 3; i <= totalPages; i++) {
      pages.push(i);
    }
    return pages;
  }

  pages.push(1);
  pages.push("ellipsis");
  for (let i = currentPage - 1; i <= currentPage + 1; i++) {
    pages.push(i);
  }
  pages.push("ellipsis");
  pages.push(totalPages);
  return pages;
}

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  className,
  showPageNumbers = true,
  disabled = false,
}: PaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  const pageNumbers = getPageNumbers(currentPage, totalPages);

  return (
    <div
      className={cn("flex flex-wrap items-center justify-center gap-1.5 sm:gap-2", className)}
    >
      <Button
        variant="outline"
        size="sm"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={disabled || currentPage === 1}
        className="gap-1"
        aria-label="Previous page"
      >
        <ChevronLeft className="h-4 w-4" />
        <span className="hidden sm:inline">Previous</span>
      </Button>

      {showPageNumbers && (
        <div className="flex items-center gap-1">
          {pageNumbers.map((page, index) => {
            if (page === "ellipsis") {
              return (
                <span
                  key={`ellipsis-${index}`}
                  className="px-1.5 py-1 text-muted-foreground"
                  aria-hidden="true"
                >
                  …
                </span>
              );
            }

            return (
              <Button
                key={page}
                variant={currentPage === page ? "default" : "outline"}
                size="sm"
                onClick={() => onPageChange(page)}
                disabled={disabled}
                className="min-w-9 px-2"
                aria-label={`Page ${page}`}
                aria-current={currentPage === page ? "page" : undefined}
              >
                {page}
              </Button>
            );
          })}
        </div>
      )}

      {totalPages > 7 && (
        <Select
          value={String(currentPage)}
          onValueChange={(value) => onPageChange(Number(value))}
          disabled={disabled}
        >
          <SelectTrigger
            className="h-8 w-[4.75rem] text-xs"
            aria-label="Jump to page"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="max-h-60">
            {Array.from({ length: totalPages }, (_, index) => index + 1).map(
              (page) => (
                <SelectItem key={page} value={String(page)}>
                  Page {page}
                </SelectItem>
              ),
            )}
          </SelectContent>
        </Select>
      )}

      <Button
        variant="outline"
        size="sm"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={disabled || currentPage === totalPages}
        className="gap-1"
        aria-label="Next page"
      >
        <span className="hidden sm:inline">Next</span>
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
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

  if (!showSummary && !showControls) {
    return null;
  }

  return (
    <div
      className={cn(
        "flex shrink-0 flex-col gap-2 border-t border-border bg-card px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-4",
        className,
      )}
    >
      {showSummary ? (
        <p className="text-xs text-muted-foreground">
          <span className="text-foreground">{totalItems}</span> {itemLabel}
          {showControls && (
            <>
              {" · "}page{" "}
              <span className="text-foreground">{currentPage}</span> of{" "}
              <span className="text-foreground">{totalPages}</span>
            </>
          )}
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">
          Page{" "}
          <span className="text-foreground">{currentPage}</span> of{" "}
          <span className="text-foreground">{totalPages}</span>
        </p>
      )}

      {showControls && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={onPageChange}
          showPageNumbers={showPageNumbers}
          disabled={disabled}
        />
      )}
    </div>
  );
}
