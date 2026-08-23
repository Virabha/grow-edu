"use client";

import { use } from "react";
import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { CatalogHero } from "@/components/catalog/catalog-hero";
import { CatalogEmpty } from "@/components/catalog/catalog-empty";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  catalogContainerClass,
  catalogSectionClass,
} from "@/components/catalog/catalog-ui";
import { useBatchBySlug } from "@/lib/hooks/use-batches";
import { BatchClassroom } from "./_components/batch-classroom";
import { BatchMarketing } from "./_components/batch-marketing";

export default function BatchDetailPage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = use(props.params);
  const { data: batch, isLoading: batchLoading } = useBatchBySlug(slug);

  if (batchLoading) {
    return (
      <div>
        <div className="bg-foreground py-12 md:py-14">
          <div className={catalogContainerClass}>
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-7">
                <Skeleton className="h-4 w-28 bg-background/15" />
                <Skeleton className="h-10 w-4/5 bg-background/15" />
                <Skeleton className="h-4 w-2/3 bg-background/10" />
              </div>
              <Skeleton className="h-56 rounded-xl bg-background/10 lg:col-span-5" />
            </div>
          </div>
        </div>
        <section className={catalogSectionClass}>
          <div className={catalogContainerClass}>
            <Skeleton className="h-40 w-full rounded-xl" />
          </div>
        </section>
      </div>
    );
  }

  if (!batch) {
    return (
      <>
        <CatalogHero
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
                <Button asChild variant="outline" size="sm" className="h-9 rounded-full">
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
    return <BatchMarketing batch={batch} slug={slug} />;
  }

  return <BatchClassroom batch={batch} slug={slug} />;
}
