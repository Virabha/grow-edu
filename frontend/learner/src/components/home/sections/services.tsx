import Link from "next/link";
import { ArrowRight, Briefcase } from "lucide-react";
import { extraStr } from "@/lib/home-copy";
import { getLucideIcon } from "@/lib/lucide-icons";
import type { HomeSectionProps } from "../home-data";
import { HomeHeading, HomeImage, HomeSection } from "../primitives";
import { tileStyle } from "./color-tile";

const SERVICE_LIMIT = 3;

export function HomeServices({ data, copy }: HomeSectionProps) {
  if (data.services.length === 0) return null;
  const rowAction = extraStr(copy, "rowAction");

  return (
    <HomeSection
      tone="tint"
      labelledBy={copy.title ? "services-heading" : undefined}
      label={copy.kicker || undefined}
    >
      <HomeHeading id="services-heading" copy={copy} />
      <ul className="h-tilt grid gap-3 sm:gap-5 md:grid-cols-3">
        {data.services.slice(0, SERVICE_LIMIT).map((service, index) => {
          const Icon = service.iconName ? getLucideIcon(service.iconName) : Briefcase;
          const image = service.imageUrl?.trim() ?? "";
          return (
            <li key={service.serviceId}>
              <Link
                href="/services"
                className="group flex h-full flex-col overflow-hidden rounded-[28px] bg-(--h-card) outline-none transition-transform duration-200 hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-primary motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                <div style={tileStyle(index)} className="relative grid aspect-[16/10] place-items-center overflow-hidden">
                  <Icon className="size-14" aria-hidden />
                  {image ? <HomeImage src={image} alt="" sizes="(min-width: 768px) 33vw, 100vw" /> : null}
                </div>
                <div className="flex flex-1 flex-col gap-2 p-6">
                  <h3 className="text-xl font-semibold">{service.title}</h3>
                  {service.description ? (
                    <p className="line-clamp-3 text-[0.9375rem] leading-relaxed text-muted-foreground">
                      {service.description}
                    </p>
                  ) : null}
                  {rowAction ? (
                    <span className="mt-auto inline-flex items-center gap-2 pt-3 text-sm font-semibold text-primary">
                      {rowAction}
                      <ArrowRight
                        className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                        aria-hidden
                      />
                    </span>
                  ) : null}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </HomeSection>
  );
}
