"use client";

import Link from "next/link";
import { catalogChipClass, catalogContainerClass } from "@/components/catalog/catalog-ui";
import type { BatchDetail } from "@/lib/api/services/batches";
import { BatchEnrollCard } from "./batch-enroll-card";
import {
  BatchMarketingBody,
  batchStatusChips,
  batchTaughtBy,
} from "./batch-marketing-body";

export function BatchMarketing({ batch, slug }: { batch: BatchDetail; slug: string }) {
  const taughtBy = batchTaughtBy(batch);
  const subtitle = [batch.shortDescription, taughtBy].filter(Boolean).join(" · ");
  const chips = batchStatusChips(batch);

  return (
    <div className={catalogContainerClass}>
      <header className="border-b border-border py-4">
        <nav aria-label="Breadcrumb" className="font-mono text-[11px] text-muted-foreground">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href="/" className="hover:text-foreground">
                Home
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li>
              <Link href="/batches" className="hover:text-foreground">
                Batches
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li className="max-w-[16rem] truncate text-foreground">{batch.title}</li>
          </ol>
        </nav>
        {batch.targetExam ? (
          <p className="mt-3 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
            {batch.targetExam}
          </p>
        ) : null}
        <h1 className="mt-1 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          {batch.title}
        </h1>
        {subtitle ? (
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{subtitle}</p>
        ) : null}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {chips.map((chip) => (
            <span key={chip} className={catalogChipClass}>
              {chip}
            </span>
          ))}
        </div>
      </header>

      <div className="grid gap-6 py-5 lg:grid-cols-[minmax(0,1fr)_19.5rem] lg:items-start">
        <aside className="lg:col-start-2 lg:row-start-1 lg:sticky lg:top-24">
          <BatchEnrollCard batch={batch} slug={slug} />
        </aside>
        <div className="lg:col-start-1 lg:row-start-1">
          <BatchMarketingBody batch={batch} />
        </div>
      </div>
    </div>
  );
}
