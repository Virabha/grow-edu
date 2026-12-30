"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { MarketingHero } from "@/components/landing/marketing-hero";
import { CatalogEmpty } from "@/components/catalog/catalog-empty";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  catalogContainerClass,
  catalogSectionClass,
} from "@/components/catalog/catalog-ui";
import { useBatchBySlug } from "@/lib/hooks/use-batches";
import { BatchClassroom } from "./batch-classroom";
import { BatchMarketing } from "./batch-marketing";

export function BatchDetailPage({
  slug,
  footer,
}: {
  slug: string;
  footer: ReactNode;
}) {
  const { data: batch, isLoading: batchLoading } = useBatchBySlug(slug);

  if (batchLoading) {
    return (
      <div className={catalogContainerClass}>
        <div className="border-b border-border py-4">
          <Skeleton className="h-3 w-40" />
          <Skeleton className="mt-3 h-8 w-2/3" />
          <Skeleton className="mt-2 h-4 w-1/2" />
        </div>
        <div className="grid gap-6 py-6 lg:grid-cols-[minmax(0,1fr)_19.5rem]">
          <Skeleton className="h-64 w-full rounded-lg" />
          <Skeleton className="h-56 w-full rounded-lg" />
        </div>
      </div>
    );
  }

  if (!batch) {
    return (
      <>
        <MarketingHero
          art={["cap"]}
          eyebrow="Live cohort"
          title="Batch not found"
          subtitle="This cohort doesn’t exist or may have been removed."
        />
        <section className={catalogSectionClass}>
          <div className={catalogContainerClass}>
            <CatalogEmpty
              icon={<GraduationCap className="size-5" />}
              title="Nothing here."
              description="Browse upcoming batches or check the link you used."
              action={
                <Button asChild variant="outline" size="sm" className="h-9">
                  <Link href="/batches">Browse all batches</Link>
                </Button>
              }
            />
          </div>
        </section>
      </>
    );
  }

  if (!batch.isEnrolled && !batch.canManage) {
    return (
      <div className="min-h-0 flex-1 overflow-y-auto">
        <BatchMarketing batch={batch} slug={slug} />
        {footer}
      </div>
    );
  }

  return <BatchClassroom batch={batch} slug={slug} />;
}
