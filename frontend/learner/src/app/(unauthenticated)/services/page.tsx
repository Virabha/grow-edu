"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { ArrowUpRight, Briefcase } from "lucide-react";

import { CatalogHero } from "@/components/catalog/catalog-hero";
import { CatalogEmpty } from "@/components/catalog/catalog-empty";
import {
  catalogContainerClass,
  catalogSectionClass,
} from "@/components/catalog/catalog-ui";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { getLucideIcon } from "@/lib/lucide-icons";
import { useServices } from "@/lib/hooks/use-cms";
import type { Service } from "@/lib/api/services/cms";
import { ServiceApplicationDialog } from "./_components/service-application-dialog";
import { cn } from "@/lib/utils";

export default function ServicesPage() {
  const { data: services = [], isLoading, isError, refetch } = useServices();
  const [selected, setSelected] = useState<Service | null>(null);

  const rows = useMemo(
    () =>
      services.map((service) => ({
        service,
        Icon: service.iconName ? getLucideIcon(service.iconName) : Briefcase,
      })),
    [services],
  );

  return (
    <div className="bg-background">
      <CatalogHero
        eyebrow="Campus services"
        title="Services"
        subtitle="Programmes and support offerings you can apply for directly from the platform."
      />

      <section className={catalogSectionClass}>
        <div className={catalogContainerClass}>
          {isLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-48 w-full rounded-md" />
              ))}
            </div>
          ) : isError ? (
            <EmptyState
              title="Could not load services"
              description="Refresh and try again."
              action={{ label: "Try again", onClick: () => void refetch() }}
            />
          ) : rows.length === 0 ? (
            <CatalogEmpty
              icon={<Briefcase className="size-5" />}
              title="No services yet"
              description="When services are published in admin, they will appear here."
            />
          ) : (
            <ul className="space-y-4">
              {rows.map(({ service, Icon }, index) => {
                const image =
                  service.screenshots?.[0] ?? service.imageUrl ?? null;
                return (
                  <li
                    key={service.serviceId}
                    className="overflow-hidden rounded-md border border-border bg-card"
                  >
                    <div
                      className={cn(
                        "grid gap-0 md:grid-cols-2",
                        index % 2 === 1 && "md:[&>*:first-child]:order-2",
                      )}
                    >
                      <div className="relative aspect-[16/10] bg-muted md:aspect-auto md:min-h-[220px]">
                        {image ? (
                          <Image
                            src={image}
                            alt={service.title}
                            fill
                            className="object-cover"
                            sizes="(max-width: 768px) 100vw, 50vw"
                            unoptimized={image.startsWith("http")}
                          />
                        ) : (
                          <div className="flex h-full min-h-[220px] items-center justify-center">
                            <Icon className="size-12 text-muted-foreground/40" />
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col justify-center gap-3 p-5 sm:p-6">
                        <div className="flex items-start gap-3">
                          <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-md border border-border bg-muted/40 text-primary">
                            <Icon className="size-4" />
                          </span>
                          <div className="min-w-0">
                            <h2 className="text-lg font-semibold tracking-tight">
                              {service.title}
                            </h2>
                            {service.description ? (
                              <p className="mt-1 text-sm leading-relaxed text-muted-foreground whitespace-pre-wrap">
                                {service.description}
                              </p>
                            ) : null}
                          </div>
                        </div>
                        <div>
                          <Button
                            type="button"
                            size="sm"
                            className="h-9 gap-1.5"
                            onClick={() => setSelected(service)}
                          >
                            Apply now
                            <ArrowUpRight className="size-3.5" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {selected ? (
        <ServiceApplicationDialog
          open={Boolean(selected)}
          onOpenChange={(open) => {
            if (!open) setSelected(null);
          }}
          service={selected}
        />
      ) : null}
    </div>
  );
}
