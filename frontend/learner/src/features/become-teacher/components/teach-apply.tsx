"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import {
  catalogContainerClass,
  catalogSectionClass,
  pressClass,
} from "@/components/catalog/catalog-ui";
import { cn } from "@/lib/utils";
import { ApplicationForm } from "./application-form";

export function TeachApply({
  serviceId,
  isLoading,
}: {
  serviceId?: string;
  isLoading: boolean;
}) {
  return (
    <section
      id="apply"
      className={cn(catalogSectionClass, "scroll-mt-20 bg-(--h-tint)")}
    >
      <div className={catalogContainerClass}>
        <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-5">
            <p className="text-sm font-semibold text-primary">
              The application
            </p>
            <h2 className="mt-1 h-display text-3xl text-foreground md:text-5xl">
              Apply to teach
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
              A short note is enough to start. The academic team reads every
              application and replies when the next intake is open.
            </p>
            <Link
              href="/instructors"
              className={cn(
                "mt-5 inline-flex h-9 items-center gap-1.5 rounded-md border border-(--h-button-line) bg-card px-3 text-sm font-medium text-foreground hover:bg-muted",
                pressClass,
              )}
            >
              Meet the faculty
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>

          <div className="lg:col-span-7">
            <ApplicationForm serviceId={serviceId} isLoading={isLoading} />
          </div>
        </div>
      </div>
    </section>
  );
}
