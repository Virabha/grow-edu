"use client";

import Link from "next/link";
import { useWhyChooseUs } from "@/lib/hooks/use-cms";
import { catalogContainerClass } from "@/components/catalog/catalog-ui";
import { SectionHeading } from "./section-heading";

export function WhyGrotutor() {
  const { data: cmsFeatures = [] } = useWhyChooseUs();
  const features = cmsFeatures.slice(0, 4).map((f) => ({
    title: f.title,
    description: f.description ?? "",
  }));

  if (features.length === 0) return null;

  return (
    <section className="bg-background py-5" aria-labelledby="why-heading">
      <div className={catalogContainerClass}>
        <SectionHeading
          id="why-heading"
          kicker="Campus"
          title="Why grotutor"
        />
        <dl className="divide-y divide-border border-y border-border">
          {features.map(({ title, description }) => (
            <div
              key={title}
              className="grid gap-1 py-2.5 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-6"
            >
              <dt
                className="text-sm font-medium text-foreground"
                dangerouslySetInnerHTML={{ __html: title }}
              />
              <dd className="text-sm text-muted-foreground">{description}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-sm">
          <Link href="/batches" className="font-medium text-primary hover:underline">
            Browse batches
          </Link>
        </p>
      </div>
    </section>
  );
}
