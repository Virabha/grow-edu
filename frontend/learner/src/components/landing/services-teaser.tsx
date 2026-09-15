import Link from "next/link";
import { Briefcase } from "lucide-react";
import { getLucideIcon } from "@/lib/lucide-icons";
import { getPublicServices, getHomeSections } from "@/lib/public-content";
import { extraStr, homeCopy } from "@/lib/home-copy";
import {
  catalogActionClass,
  catalogRailClass,
  catalogRowClass,
  pressClass,
} from "@/components/catalog/catalog-ui";
import { cn } from "@/lib/utils";
import { LandingSection } from "./landing-section";
import { CopyHeading } from "./section-heading";

export async function ServicesTeaser() {
  const [services, sections] = await Promise.all([
    getPublicServices(),
    getHomeSections(),
  ]);
  if (services.length === 0) return null;
  const copy = homeCopy(sections, "services");
  const rowAction = extraStr(copy, "rowAction");

  return (
    <LandingSection labelledBy={copy.title ? "services-heading" : undefined}>
      <CopyHeading id="services-heading" copy={copy} />
      <ul className="grid gap-2">
        {services.slice(0, 3).map((service) => {
          const Icon = service.iconName ? getLucideIcon(service.iconName) : Briefcase;
          return (
            <li key={service.serviceId}>
              <Link
                href="/services"
                className={cn(
                  catalogRowClass,
                  catalogRailClass.course,
                  pressClass,
                )}
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-md border border-border bg-muted/50 text-primary">
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">
                    {service.title}
                  </p>
                  {service.description ? (
                    <p className="line-clamp-1 font-mono text-[11px] text-muted-foreground">
                      {service.description}
                    </p>
                  ) : null}
                </div>
                {rowAction ? <span className={catalogActionClass}>{rowAction}</span> : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </LandingSection>
  );
}
