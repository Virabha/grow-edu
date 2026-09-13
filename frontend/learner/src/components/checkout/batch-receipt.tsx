"use client";

import type { ReactNode } from "react";
import { CalendarDays, Loader2 } from "lucide-react";
import {
  CatalogDiscountBadge,
  catalogDiscountPercent,
} from "@/components/catalog/catalog-listing-card";
import { letterMark } from "@/components/catalog/letter-mark";
import {
  catalogRailClass,
  letterTileClass,
} from "@/components/catalog/catalog-ui";
import { SecureImage } from "@/components/ui/secure-image";
import type { BatchDetail, BatchTeacher } from "@/lib/api/services/batches";
import { formatMoney, formatSchedule } from "@/lib/format";
import { cn } from "@/lib/utils";

function facultyLine(teachers: BatchTeacher[]) {
  const names = [...teachers]
    .sort((a, b) => Number(b.role === "LEAD") - Number(a.role === "LEAD"))
    .map((t) => [t.firstName, t.lastName].filter(Boolean).join(" ").trim())
    .filter(Boolean);
  if (!names.length) return null;
  return names.slice(0, 2).join(" · ");
}

export type ReceiptStatus = "due" | "review" | "enrolled" | "blocked";

function statusCopy(status: ReceiptStatus) {
  if (status === "enrolled") return "Paid";
  if (status === "review") return "Under review";
  if (status === "blocked") return "Unavailable";
  return "Amount payable";
}

export function BatchReceipt({
  batch,
  dueAmount,
  paymentId,
  status,
  action,
}: {
  batch: BatchDetail;
  dueAmount: number;
  paymentId?: string | null;
  status: ReceiptStatus;
  action?: ReactNode;
}) {
  const faculty = facultyLine(batch.teachers ?? []);
  const discount = catalogDiscountPercent(dueAmount, batch.compareAtPrice);
  const list =
    batch.compareAtPrice && batch.compareAtPrice > dueAmount
      ? batch.compareAtPrice
      : null;
  const off = list ? list - dueAmount : 0;

  return (
    <aside
      className={cn(
        "overflow-hidden rounded-md border border-border bg-card",
        catalogRailClass.batch,
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
          Fee challan
        </p>
        <p className="font-mono text-[10px] font-medium uppercase tracking-wide text-primary">
          {statusCopy(status)}
        </p>
      </div>

      <div className="flex items-center gap-2.5 border-b border-border px-3 py-2.5">
        {batch.thumbnail ? (
          <div className="relative size-10 shrink-0 overflow-hidden rounded-md bg-muted">
            <SecureImage
              src={batch.thumbnail}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
            />
          </div>
        ) : (
          <span className={letterTileClass}>{letterMark(batch.title)}</span>
        )}
        <div className="min-w-0 flex-1">
          {batch.targetExam ? (
            <p className="truncate font-mono text-[11px] font-medium uppercase tracking-wide text-primary">
              {batch.targetExam}
            </p>
          ) : null}
          <p className="truncate text-sm font-medium leading-snug text-foreground">
            {batch.title}
          </p>
        </div>
      </div>

      <div className="space-y-1.5 px-3 py-2.5">
        {faculty ? (
          <p className="truncate text-xs text-muted-foreground">{faculty}</p>
        ) : null}
        <p className="flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
          <CalendarDays className="size-3 shrink-0" aria-hidden />
          <span className="truncate">
            {formatSchedule(batch.startDate, batch.endDate)}
          </span>
        </p>
      </div>

      <dl className="space-y-1.5 border-t border-dashed border-border px-3 py-2.5 font-mono text-[12px]">
        {list ? (
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-muted-foreground">List price</dt>
            <dd className="text-muted-foreground line-through">
              {formatMoney(list, batch.currency)}
            </dd>
          </div>
        ) : null}
        {off > 0 ? (
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-muted-foreground">Discount</dt>
            <dd className="text-foreground">
              −{formatMoney(off, batch.currency)}
            </dd>
          </div>
        ) : null}
        <div className="flex items-end justify-between gap-3 pt-1">
          <dt className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
            {statusCopy(status)}
          </dt>
          <dd className="text-right">
            <span className="block text-2xl font-semibold leading-none tracking-tight text-foreground">
              {formatMoney(dueAmount, batch.currency)}
            </span>
            {discount ? (
              <span className="mt-1.5 inline-block">
                <CatalogDiscountBadge percent={discount} />
              </span>
            ) : null}
          </dd>
        </div>
      </dl>

      {paymentId ? (
        <p className="border-t border-border px-3 py-1.5 font-mono text-[10px] text-muted-foreground">
          Ref {paymentId.slice(0, 8).toUpperCase()}
        </p>
      ) : null}

      {action ? (
        <div className="border-t border-border p-3">{action}</div>
      ) : status === "due" ? (
        <div className="border-t border-border">
          <p className="bg-primary px-3 py-2.5 text-center font-mono text-[11px] font-medium text-primary-foreground">
            Pay {formatMoney(dueAmount, batch.currency)} exactly
          </p>
        </div>
      ) : status === "review" ? (
        <p className="flex items-center gap-2 border-t border-border px-3 py-2.5 font-mono text-[11px] text-amber-800 dark:text-amber-300">
          <Loader2 className="size-3.5 animate-spin" aria-hidden />
          Waiting on admin review
        </p>
      ) : null}
    </aside>
  );
}
