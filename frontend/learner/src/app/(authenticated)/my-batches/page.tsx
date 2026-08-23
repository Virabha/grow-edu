"use client";

import { useRouter } from "next/navigation";
import { CalendarDays, GraduationCap } from "lucide-react";
import { PageLayout } from "@/components/layout/page-layout";
import { EmptyState } from "@/components/ui/empty-state";
import {
  CatalogCardGridSkeleton,
  CatalogListingCard,
  CatalogStatusBadge,
} from "@/components/catalog/catalog-listing-card";
import {
  catalogGridClass,
  catalogOverlayMetaClass,
} from "@/components/catalog/catalog-ui";
import { useMyBatches } from "@/lib/hooks/use-batches";
import type { MyBatch } from "@/lib/api/services/batches";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function MyBatchesPage() {
  const router = useRouter();
  const { data: enrolments = [], isLoading } = useMyBatches();
  const batches = enrolments.filter((item) => item.deliveryMode !== "RECORDED");

  return (
    <PageLayout
      subtitle="Library"
      header="My batches"
      description="Your enrolled cohorts — live classes, recordings, and announcements."
    >
      {isLoading ? (
        <CatalogCardGridSkeleton />
      ) : batches.length === 0 ? (
        <EmptyState
          title="You're not enrolled in any batches yet"
          description="Browse upcoming batches or contact your admin for access."
          icon={<GraduationCap />}
          action={{
            label: "Browse batches",
            onClick: () => router.push("/batches"),
          }}
        />
      ) : (
        <div className={catalogGridClass}>
          {batches.map((b) => (
            <MyBatchCard key={b.batchId} batch={b} />
          ))}
        </div>
      )}
    </PageLayout>
  );
}

function MyBatchCard({ batch }: { batch: MyBatch }) {
  return (
    <CatalogListingCard
      href={`/batches/${batch.slug}`}
      title={batch.title}
      thumbnail={batch.thumbnail}
      placeholderIcon={GraduationCap}
      eyebrow={batch.targetExam ?? undefined}
      meta={
        <p className={catalogOverlayMetaClass}>
          <CalendarDays className="size-3.5 shrink-0 opacity-70" />
          {formatDate(batch.startDate)} – {formatDate(batch.endDate)}
        </p>
      }
      footerLabel="Enter batch"
      badges={<CatalogStatusBadge status={batch.status} />}
    />
  );
}
