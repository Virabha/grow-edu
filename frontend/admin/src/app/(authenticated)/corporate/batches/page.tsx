"use client";
import { useEffect } from "react";
import { BookOpen, GraduationCap } from "lucide-react";
import Link from "next/link";

import { PageLayout } from "@/components/layout/page-layout";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useMyContracts, type ContractStatus } from "@/features/corporate/hooks/use-corporate";

const STATUS_TONE: Record<ContractStatus, string> = {
  DRAFT: "bg-muted text-muted-foreground",
  AWAITING_PAYMENT: "bg-amber-100 text-amber-900",
  ACTIVE: "bg-emerald-100 text-emerald-900",
  EXPIRING: "bg-amber-100 text-amber-900",
  EXPIRED: "bg-muted text-muted-foreground",
  CANCELLED: "bg-muted text-muted-foreground",
};

export default function CorporateBatchesPage() {
  const { data: contracts, isLoading } = useMyContracts();

  useEffect(() => {
    document.title = "Batches · Corporate · grotutor";
  }, []);

  const batchMap = new Map<
    string,
    { batchId: string; title: string; slug: string; contractTitles: string[]; contractStatus: ContractStatus }
  >();

  contracts?.forEach((contract) => {
    contract.batches.forEach((batch) => {
      const existing = batchMap.get(batch.batchId);
      if (existing) {
        existing.contractTitles.push(contract.title);
      } else {
        batchMap.set(batch.batchId, {
          batchId: batch.batchId,
          title: batch.title,
          slug: batch.slug,
          contractTitles: [contract.title],
          contractStatus: contract.status,
        });
      }
    });
  });

  const batches = Array.from(batchMap.values());

  return (
    <PageLayout
      header="Batches"
      description="Batches your organisation's contracts include access to."
    >
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-16 rounded-md" />
          <Skeleton className="h-16 rounded-md" />
          <Skeleton className="h-16 rounded-md" />
        </div>
      ) : batches.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <GraduationCap className="mx-auto size-12 text-muted-foreground/40" />
          <p className="mt-4 text-base font-medium text-foreground">
            No batches yet
          </p>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">
            Batches are assigned to your contracts by grotutor administrators. Once assigned, they appear here.
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {batches.map((batch) => (
            <li
              key={batch.batchId}
              className="flex items-center justify-between gap-4 rounded-md border border-border bg-card px-4 py-3 text-sm"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-muted/50 text-muted-foreground">
                  <BookOpen className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{batch.title}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {batch.contractTitles.join(" · ")}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Badge className={STATUS_TONE[batch.contractStatus]}>
                  {batch.contractStatus.toLowerCase().replace("_", " ")}
                </Badge>
                <Link
                  href={`/courses/${batch.slug}/learn`}
                  className="text-xs text-primary underline-offset-4 hover:underline"
                >
                  Open
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted-foreground">
        Showing batches from {contracts?.length ?? 0} contract{(contracts?.length ?? 0) === 1 ? "" : "s"}. Contact your grotutor administrator to add or change batch assignments.
      </p>
    </PageLayout>
  );
}
