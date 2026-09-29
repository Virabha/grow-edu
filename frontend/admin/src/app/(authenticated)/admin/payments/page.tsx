"use client";
import { useCallback, useState } from "react";
import { CreditCard, Download } from "lucide-react";
import { toast } from "sonner";
import { PageLayout } from "@/components/layout/page-layout";
import { PageFilters } from "@/components/layout/page-filters";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { PaginationBar } from "@/components/ui/pagination";
import { useDebounce } from "@/hooks/use-debounce";
import {
  usePayments,
  usePaymentById,
} from "@/features/payments/hooks/use-payments";
import type { Payment } from "@/features/payments/api/payments.api";
import { PaymentStatusBadge } from "@/features/payments/components/payment-status-badge";
import { PaymentDetailSheet } from "@/features/payments/components/payment-detail-sheet";

const STATUS_OPTIONS = [
  { value: "all", label: "All status" },
  { value: "PENDING", label: "Pending" },
  { value: "PROOF_UPLOADED", label: "Awaiting review" },
  { value: "COMPLETED", label: "Completed" },
  { value: "REJECTED", label: "Rejected" },
  { value: "FAILED", label: "Failed" },
  { value: "REFUNDED", label: "Refunded" },
];

const GATEWAY_OPTIONS = [
  { value: "all", label: "All gateways" },
  { value: "MANUAL_QR", label: "Manual QR" },
  { value: "RAZORPAY", label: "Razorpay" },
  { value: "FREE", label: "Free" },
];

const PAYMENT_COLUMNS: DataTableColumn<Payment>[] = [
  {
    key: "payment",
    header: "Payment",
    cell: (payment) => (
      <div className="max-w-[180px] py-3">
        <p className="truncate font-mono text-xs text-foreground">
          {payment.paymentId.slice(0, 8)}…
        </p>
        {payment.transactionId && (
          <p className="truncate font-mono text-[10px] text-muted-foreground">
            txn · {payment.transactionId}
          </p>
        )}
      </div>
    ),
  },
  {
    key: "learner",
    header: "Learner",
    hideBelow: "md",
    cell: (payment) =>
      payment.learnerEmail ? (
        <div className="max-w-[160px]">
          <p className="truncate text-xs text-foreground">
            {[payment.learnerFirstName, payment.learnerLastName]
              .filter(Boolean)
              .join(" ") || "—"}
          </p>
          <p className="truncate text-[10px] text-muted-foreground">
            {payment.learnerEmail}
          </p>
        </div>
      ) : (
        <span className="text-xs text-muted-foreground">—</span>
      ),
  },
  {
    key: "course",
    header: "Course",
    hideBelow: "lg",
    cell: (payment) => (
      <p className="max-w-[140px] truncate text-xs text-muted-foreground">
        {payment.batchTitle ?? "—"}
      </p>
    ),
  },
  {
    key: "amount",
    header: "Amount",
    cell: (payment) => `₹${parseFloat(String(payment.amount)).toFixed(2)}`,
    className: "whitespace-nowrap font-display text-base font-medium",
  },
  {
    key: "gateway",
    header: "Gateway",
    hideBelow: "sm",
    cell: (payment) => payment.gateway,
    className: "text-xs text-muted-foreground",
  },
  {
    key: "status",
    header: "Status",
    cell: (payment) => <PaymentStatusBadge status={payment.status} />,
  },
  {
    key: "created",
    header: "Created",
    hideBelow: "md",
    cell: (payment) => new Date(payment.createdAt).toLocaleDateString(),
    className: "text-xs text-muted-foreground",
  },
];

export default function PaymentManagementPage() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 500);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("all");
  const [gatewayFilter, setGatewayFilter] = useState("all");

  const [detailPaymentId, setDetailPaymentId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const { data: paymentsData, isLoading, isFetching } = usePayments({
    enabled: true,
    filters: {
      search: debouncedSearch || undefined,
      limit: 20,
      page,
      status: statusFilter === "all" ? undefined : statusFilter,
      gateway: gatewayFilter === "all" ? undefined : gatewayFilter,
    },
  });

  const { data: paymentDetail, isLoading: detailLoading } = usePaymentById(
    detailPaymentId,
    sheetOpen,
  );

  const payments = paymentsData?.data ?? [];
  const pagination = paymentsData?.pagination;
  const totalPages = pagination?.totalPages ?? 0;
  const isFiltered =
    !!debouncedSearch ||
    statusFilter !== "all" ||
    gatewayFilter !== "all";

  const openDetail = useCallback((paymentId: string) => {
    setDetailPaymentId(paymentId);
    setSheetOpen(true);
  }, []);

  const onExport = async () => {
    if (payments.length === 0) {
      toast.warning("No payment data available to export");
      return;
    }
    const { exportToCSV } = await import("@/lib/utils/export");
    exportToCSV(
      payments.map((p) => ({
        "Payment ID": p.paymentId,
        "Transaction ID": p.transactionId ?? "",
        Amount: `₹${parseFloat(String(p.amount)).toFixed(2)}`,
        Gateway: p.gateway,
        Status: p.status,
        Date: new Date(p.createdAt).toLocaleDateString(),
      })),
      "payments_export",
    );
    toast.success("Exported.");
  };

  return (
    <PageLayout
      scrollable={false}
      className="flex min-h-0 flex-1 flex-col"
      header="Payments"
      description="Track platform revenue, transactions, and verification queue."
      actions={
        <Button variant="outline" onClick={onExport} className="gap-1.5">
          <Download className="size-3.5" />
          Export CSV
        </Button>
      }
      filters={
        <PageFilters
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by ID, learner name or email…"
        >
          <Select
            value={statusFilter}
            onValueChange={(v) => {
              setStatusFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-full text-xs sm:w-[160px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={gatewayFilter}
            onValueChange={(v) => {
              setGatewayFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-full text-xs sm:w-[140px]">
              <SelectValue placeholder="Gateway" />
            </SelectTrigger>
            <SelectContent>
              {GATEWAY_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </PageFilters>
      }
      pagination={
        <PaginationBar
          currentPage={page}
          totalPages={totalPages}
          totalItems={pagination?.total}
          itemLabel={pagination?.total === 1 ? "payment" : "payments"}
          onPageChange={setPage}
          disabled={isFetching}
        />
      }
    >
      <DataTable
        data={payments}
        columns={PAYMENT_COLUMNS}
        rowKey={(payment) => payment.paymentId}
        isLoading={isLoading}
        empty={
          isFiltered
            ? {
                title: "No payments match your filters",
                description: "Try adjusting your search or selecting a different status.",
                icon: <CreditCard className="h-12 w-12" />,
                action: {
                  label: "Clear filters",
                  onClick: () => {
                    setSearch("");
                    setStatusFilter("all");
                    setGatewayFilter("all");
                    setPage(1);
                  },
                },
              }
            : {
                title: "No payments yet",
                description:
                  "Transactions appear here once learners purchase courses.",
                icon: <CreditCard className="h-12 w-12" />,
              }
        }
        onRowClick={(payment) => openDetail(payment.paymentId)}
        rowActions={(payment) => (
          <Button
            variant="outline"
            size="sm"
            onClick={() => openDetail(payment.paymentId)}
          >
            View
          </Button>
        )}
        actionsHeader="Action"
        className={isFetching ? "opacity-50" : undefined}
      />

      <PaymentDetailSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        payment={paymentDetail}
        isLoading={detailLoading}
      />
    </PageLayout>
  );
}
