"use client";

import { useMemo, useState } from "react";
import { Briefcase } from "lucide-react";
import { CatalogHero } from "@/components/catalog/catalog-hero";
import { CatalogEmpty } from "@/components/catalog/catalog-empty";
import {
  catalogActionClass,
  catalogContainerClass,
  catalogRailClass,
  catalogRowClass,
  catalogSectionClass,
  catalogThumbClass,
  letterTileClass,
  pressClass,
} from "@/components/catalog/catalog-ui";
import { EmptyState } from "@/components/ui/empty-state";
import { SecureImage } from "@/components/ui/secure-image";
import { getLucideIcon } from "@/lib/lucide-icons";
import { useServices } from "@/lib/hooks/use-cms";
import type { Service } from "@/lib/api/services/cms";
import type { PageChrome } from "@/lib/public-content";
import { letterMark } from "@/components/catalog/letter-mark";
import { ServiceApplicationDialog } from "./service-application-dialog";
import { cn } from "@/lib/utils";

export function ServicesView({ chrome }: { chrome: PageChrome }) {
  const { data: services = [], isLoading, isError, refetch } = useServices();
  const [selected, setSelected] = useState<Service | null>(null);
  const applyLabel = chrome.servicesApplyLabel;
  const showHero = Boolean(
    chrome.servicesKicker || chrome.servicesTitle || chrome.servicesSubtitle,
  );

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
      {showHero ? (
        <CatalogHero
          eyebrow={chrome.servicesKicker || undefined}
          title={chrome.servicesTitle || undefined}
          subtitle={chrome.servicesSubtitle || undefined}
        />
      ) : null}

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
            <ul className="space-y-2">
              {rows.map(({ service, Icon, image }) => (
                <li key={service.serviceId}>
                  <button
                    type="button"
                    onClick={() => setSelected(service)}
                    className={cn(
                      catalogRowClass,
                      catalogRailClass.course,
                      pressClass,
                      "w-full text-left",
                    )}
                  >
                    {image ? (
                      <div className={catalogThumbClass}>
                        <SecureImage
                          src={image}
                          alt=""
                          className="size-full object-cover"
                        />
                      </div>
                    ) : (
                      <span className={letterTileClass}>
                        {letterMark(service.title)}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">
                        {service.title}
                      </p>
                      {service.description ? (
                        <p className="line-clamp-2 font-mono text-[11px] text-muted-foreground">
                          {service.description}
                        </p>
                      ) : (
                        <p className="font-mono text-[11px] text-muted-foreground">
                          <Icon className="mr-1 inline size-3" />
                        </p>
                      )}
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
