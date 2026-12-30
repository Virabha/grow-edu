"use client";

import { CatalogDetailHero } from "@/components/catalog/catalog-detail-hero";
import { catalogContainerClass } from "@/components/catalog/catalog-ui";
import type { BatchDetail } from "@/lib/api/services/batches";
import { BatchEnrollCard } from "./batch-enroll-card";
import {
  BatchMarketingBody,
  batchStatusChips,
  batchTaughtBy,
} from "./batch-marketing-body";

export function BatchMarketing({ batch, slug }: { batch: BatchDetail; slug: string }) {
  return (
    <>
      <CatalogDetailHero
        parent={{ href: "/batches", label: "Batches" }}
        title={batch.title}
        eyebrow={batch.targetExam}
        description={batch.shortDescription}
        credit={batchTaughtBy(batch)}
        thumbnail={batch.thumbnail}
        chips={batchStatusChips(batch)}
      />
      <div className={catalogContainerClass}>
      <div className="grid gap-6 py-6 md:py-8 lg:grid-cols-[minmax(0,1fr)_19.5rem] lg:items-start">
        <aside className="lg:col-start-2 lg:row-start-1 lg:sticky lg:top-24">
          <BatchEnrollCard batch={batch} slug={slug} />
        </aside>
        <div className="lg:col-start-1 lg:row-start-1">
          <BatchMarketingBody batch={batch} />
        </div>
      </div>
      </div>
    </>
  );
}
