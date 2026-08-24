"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { DataTableSkeleton } from "@/components/ui/data-table-skeleton";
import { PaginationBar } from "@/components/ui/pagination";

export type SortDirection = "asc" | "desc";

export interface DataTableColumn<T> {
  key: string;
  header: React.ReactNode;
  cell: (row: T) => React.ReactNode;
  className?: string;
  headerClassName?: string;
  align?: "left" | "center" | "right";
  hideBelow?: "sm" | "md" | "lg" | "xl";
  sortable?: boolean;
  width?: string;
}

export interface DataTableEmpty {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  illustration?: string;
  action?: { label: string; onClick: () => void };
}

export interface DataTableSort {
  key: string;
  direction: SortDirection;
}

export interface DataTablePagination {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems?: number;
  itemLabel?: string;
  disabled?: boolean;
}

interface DataTableProps<T> {
  data: T[];
  columns: DataTableColumn<T>[];
  rowKey: (row: T, index: number) => string;
  isLoading?: boolean;
  empty?: DataTableEmpty;
  onRowClick?: (row: T) => void;
  rowActions?: (row: T) => React.ReactNode;
  actionsHeader?: string;
  sort?: DataTableSort;
  onSortChange?: (key: string) => void;
  pagination?: DataTablePagination;
  caption?: string;
  rowClassName?: (row: T) => string | undefined;
  className?: string;
  /** When true, table fills available height and only the body scrolls. */
  fillHeight?: boolean;
}

const HIDE_BELOW: Record<
  NonNullable<DataTableColumn<never>["hideBelow"]>,
  string
> = {
  sm: "hidden sm:table-cell",
  md: "hidden md:table-cell",
  lg: "hidden lg:table-cell",
  xl: "hidden xl:table-cell",
};

const ALIGN: Record<NonNullable<DataTableColumn<never>["align"]>, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

function columnClasses<T>(column: DataTableColumn<T>): string {
  return cn(
    column.hideBelow && HIDE_BELOW[column.hideBelow],
    column.align && ALIGN[column.align],
  );
}

export function DataTable<T>({
  data,
  columns,
  rowKey,
  isLoading = false,
  empty,
  onRowClick,
  rowActions,
  actionsHeader = "Actions",
  sort,
  onSortChange,
  pagination,
  caption,
  rowClassName,
  className,
  fillHeight = true,
}: DataTableProps<T>) {
  if (isLoading) {
    return <DataTableSkeleton columnCount={columns.length} showToolbar={false} />;
  }

  if (data.length === 0) {
    return (
      <EmptyState
        title={empty?.title ?? "Nothing here yet"}
        description={empty?.description}
        icon={empty?.icon}
        illustration={empty?.illustration}
        action={empty?.action}
      />
    );
  }

  const hasActions = rowActions !== undefined;
  const showPagination =
    pagination &&
    (pagination.totalPages > 1 || pagination.totalItems !== undefined);

  return (
    <div
      className={cn(
        fillHeight && "flex min-h-0 flex-1 flex-col",
        className,
      )}
    >
      <div
        className={cn(
          "flex min-h-0 flex-col overflow-hidden rounded-2xl border border-border bg-card",
          fillHeight && "min-h-0 flex-1 max-h-[calc(100dvh-10rem)]",
        )}
      >
        <Table
          containerClassName={cn(
            "min-h-0 flex-1 overflow-auto overflow-x-auto",
            fillHeight && "max-h-full",
          )}
        >
          {caption && <caption className="sr-only">{caption}</caption>}
          <TableHeader className="sticky top-0 z-10 bg-card [&_tr]:border-b [&_tr]:border-border/70">
            <TableRow>
              {columns.map((column) => {
                const isSorted = sort?.key === column.key;
                const sortable = column.sortable && onSortChange !== undefined;

                return (
                  <TableHead
                    key={column.key}
                    style={column.width ? { width: column.width } : undefined}
                    aria-sort={
                      isSorted
                        ? sort.direction === "asc"
                          ? "ascending"
                          : "descending"
                        : sortable
                          ? "none"
                          : undefined
                    }
                    className={cn(
                      columnClasses(column),
                      column.headerClassName,
                    )}
                  >
                    {sortable ? (
                      <button
                        type="button"
                        onClick={() => onSortChange(column.key)}
                        className="inline-flex items-center gap-1 rounded-sm hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {column.header}
                        {isSorted ? (
                          sort.direction === "asc" ? (
                            <ArrowUp className="size-3" />
                          ) : (
                            <ArrowDown className="size-3" />
                          )
                        ) : (
                          <ChevronsUpDown className="size-3 opacity-40" />
                        )}
                      </button>
                    ) : (
                      column.header
                    )}
                  </TableHead>
                );
              })}
              {hasActions && (
                <TableHead className="w-[1%] whitespace-nowrap bg-card text-right">
                  {actionsHeader}
                </TableHead>
              )}
            </TableRow>
          </TableHeader>

          <TableBody>
            {data.map((row, index) => (
              <TableRow
                key={rowKey(row, index)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(
                  "border-b-border/60 transition-colors hover:bg-muted/40",
                  onRowClick && "cursor-pointer",
                  rowClassName?.(row),
                )}
              >
                {columns.map((column) => (
                  <TableCell
                    key={column.key}
                    className={cn(columnClasses(column), column.className)}
                  >
                    {column.cell(row)}
                  </TableCell>
                ))}
                {hasActions && (
                  <TableCell
                    className="whitespace-nowrap text-right"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <div className="flex items-center justify-end gap-1">
                      {rowActions(row)}
                    </div>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {showPagination && pagination && (
          <PaginationBar
            currentPage={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={pagination.onPageChange}
            totalItems={pagination.totalItems}
            itemLabel={pagination.itemLabel}
            disabled={pagination.disabled}
          />
        )}
      </div>
    </div>
  );
}
