"use client";

import { Suspense, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Receipt, Search } from "lucide-react";

import { FilterBar } from "@/components/layout/filter-bar";
import { PageLayout } from "@/components/layout/page-layout";
import { OrderDetailDialog } from "@/components/orders/order-detail-dialog";
import {
  OrderStatusChip,
  RefundStatusChip,
} from "@/components/orders/order-status-chip";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { ListRow } from "@/components/ui/list-row";
import { PaginationBar } from "@/components/ui/pagination";
import { SecureImage } from "@/components/ui/secure-image";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDebounce } from "@/hooks/use-debounce";
import { useOrder, useOrders } from "@/lib/hooks/use-orders";
import { formatDate, formatMoney } from "@/lib/format";
import { getApiError } from "@/lib/api/errors";

const STATUSES = [
  { value: "all", label: "All orders" },
  { value: "COMPLETED", label: "Paid" },
  { value: "PROOF_UPLOADED", label: "Under review" },
  { value: "PENDING", label: "Awaiting payment" },
  { value: "FAILED", label: "Failed" },
  { value: "REFUNDED", label: "Refunded" },
] as const;

function OrdersView() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [deepLinkDismissed, setDeepLinkDismissed] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  const debouncedSearch = useDebounce(search, 300);

  const { data, isLoading, isError, error, refetch } = useOrders({
    status,
    search: debouncedSearch || undefined,
    page,
    limit: 8,
  });

  const orders = data?.data ?? [];
  const pagination = data?.pagination;

  const deepLinkId = searchParams.get("order");
  const openOrderId =
    pickedId ?? (deepLinkDismissed ? null : deepLinkId) ?? null;
  const { data: selected } = useOrder(openOrderId);

  function closeDetail(open: boolean) {
    if (!open) {
      setPickedId(null);
      if (deepLinkId) {
        setDeepLinkDismissed(true);
        router.replace("/orders");
      }
    }
  }

  return (
    <>
      <PageLayout
        subtitle="Billing"
        header="Order history"
        description="Every purchase, its invoice, and where a refund stands."
        contentRef={listRef}
        toolbar={
          <FilterBar
            leading={
              <div className="relative min-w-0 w-full flex-1 sm:min-w-[16rem] lg:max-w-2xl">
                <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search by invoice number or course…"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  className="h-9 pl-8 text-sm"
                  aria-label="Search orders"
                />
              </div>
            }
            trailing={
              <Select
                value={status}
                onValueChange={(value) => {
                  setStatus(value);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-9 w-full border-(--h-button-line) text-xs sm:w-[180px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUSES.map((s) => (
                    <SelectItem key={s.value} value={s.value}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            }
          />
        }
        footer={
          pagination ? (
            <PaginationBar
              currentPage={pagination.page}
              totalPages={pagination.totalPages}
              totalItems={pagination.total}
              itemLabel="orders"
              onPageChange={(p) => {
                setPage(p);
                listRef.current?.scrollTo({ top: 0 });
              }}
            />
          ) : undefined
        }
      >
        {isError ? (
          <EmptyState
            title="We could not load your orders"
            description={getApiError(error, "Please try again.").message}
            icon={<Receipt />}
            action={{ label: "Try again", onClick: () => void refetch() }}
          />
        ) : isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-[72px] w-full rounded-md" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <EmptyState
            title={
              search || status !== "all"
                ? "No orders match those filters"
                : "No orders yet"
            }
            description={
              search || status !== "all"
                ? "Try a different search term or clear the status filter."
                : "When you buy a course, the invoice will appear here."
            }
            icon={<Receipt />}
            action={
              search || status !== "all"
                ? {
                    label: "Clear filters",
                    onClick: () => {
                      setSearch("");
                      setStatus("all");
                      setPage(1);
                    },
                  }
                : undefined
            }
          />
        ) : (
          <ul className="space-y-2">
            {orders.map((order) => {
              const [firstItem] = order.items;
              const extra = order.items.length - 1;
              return (
                <li key={order.orderId}>
                  <ListRow
                    media={
                      <span className="h-12 w-20 shrink-0 overflow-hidden rounded-md bg-muted">
                        {firstItem ? (
                          <SecureImage
                            src={firstItem.thumbnail}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : null}
                      </span>
                    }
                    title={
                      <>
                        {firstItem?.title ?? order.invoiceNo}
                        {extra > 0 ? (
                          <span className="text-muted-foreground"> + {extra} more</span>
                        ) : null}
                      </>
                    }
                    meta={`${order.invoiceNo} · ${formatDate(order.placedAt)}`}
                    badges={
                      <>
                        <OrderStatusChip status={order.status} />
                        <RefundStatusChip status={order.refundStatus} />
                      </>
                    }
                    trailing={
                      <span className="flex shrink-0 flex-col items-end gap-1.5">
                        <span className="text-sm font-medium tabular-nums">
                          {formatMoney(order.total, order.currency)}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs"
                          onClick={() => setPickedId(order.orderId)}
                        >
                          View invoice
                        </Button>
                      </span>
                    }
                  />
                </li>
              );
            })}
          </ul>
        )}
      </PageLayout>

      <OrderDetailDialog
        order={selected ?? null}
        open={!!openOrderId && !!selected}
        onOpenChange={closeDetail}
      />
    </>
  );
}

export default function OrdersPage() {
  return (
    <Suspense
      fallback={
        <PageLayout header="Order history">
          <Skeleton className="h-64 w-full rounded-md" />
        </PageLayout>
      }
    >
      <OrdersView />
    </Suspense>
  );
}
