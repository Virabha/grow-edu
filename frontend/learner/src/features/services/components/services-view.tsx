"use client";

import { useMemo, useState } from "react";
import { Briefcase } from "lucide-react";
import { MarketingHero } from "@/components/landing/marketing-hero";
import { CatalogEmpty } from "@/components/catalog/catalog-empty";
import {
  catalogActionClass,
  catalogContainerClass,
  catalogRowClass,
  catalogSectionClass,
  pressClass,
} from "@/components/catalog/catalog-ui";
import { EmptyState } from "@/components/ui/empty-state";
import { canOptimize } from "@/components/home/media-url";
import { QuietImage } from "@/components/home/quiet-image";
import { tileStyle } from "@/components/home/sections/color-tile";
import { getLucideIcon } from "@/lib/lucide-icons";
import { useServices } from "@/lib/hooks/use-cms";
import type { Service } from "@/lib/api/services/cms";
import type { PageChrome } from "@/lib/public-content";
import { ServiceApplicationDialog } from "./service-application-dialog";
import { cn } from "@/lib/utils";

export function ServicesView({ chrome }: { chrome: PageChrome }) {
  const { data: services = [], isLoading, isError, refetch } = useServices();
  const [selected, setSelected] = useState<Service | null>(null);
  const applyLabel = chrome.servicesApplyLabel;

  const rows = useMemo(
    () =>
      services.map((service) => ({
        service,
        Icon: service.iconName ? getLucideIcon(service.iconName) : Briefcase,
        image: service.screenshots?.[0] ?? service.imageUrl ?? null,
      })),
    [services],
  );

  return (
    <div className="bg-background">
              <MarketingHero
          tone="lime"
          art={["layers", "hex", "spark"]}
          eyebrow={chrome.servicesKicker || undefined}
          title={chrome.servicesTitle || "Services"}
          subtitle={chrome.servicesSubtitle || undefined}
        />

      <section className={catalogSectionClass}>
        <div className={catalogContainerClass}>
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-14 animate-pulse rounded-md bg-muted" />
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
              description="When services are published, they will appear here."
            />
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {rows.map(({ service, Icon, image }, index) => (
                <li key={service.serviceId}>
                  <button
                    type="button"
                    onClick={() => setSelected(service)}
                    className={cn(
                      catalogRowClass,
                      pressClass,
                      "w-full text-left",
                    )}
                  >
                    <span
                      style={tileStyle(index)}
                      className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-[14px]"
                    >
                      <Icon className="size-7" aria-hidden />
                      {image ? (
                        <QuietImage
                          src={image}
                          sizes="4rem"
                          optimized={canOptimize(image)}
                          className="absolute inset-0 size-full object-cover"
                        />
                      ) : null}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-base font-semibold text-foreground">
                        {service.title}
                      </p>
                      {service.description ? (
                        <p className="line-clamp-2 text-sm text-muted-foreground">
                          {service.description}
                        </p>
                      ) : null}
                    </div>
                    {applyLabel ? (
                      <span className={catalogActionClass}>{applyLabel}</span>
                    ) : null}
                  </button>
                </li>
              ))}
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
