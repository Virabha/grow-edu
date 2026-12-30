import Link from "next/link";
import { ArrowUpRight, Briefcase } from "lucide-react";
import { extraStr } from "@/lib/home-copy";
import { getLucideIcon } from "@/lib/lucide-icons";
import type { HomeSectionProps } from "../home-data";
import { HomeHeading, HomeImage, HomeSection } from "../primitives";

const SERVICE_LIMIT = 3;

export function HomeServices({ data, copy }: HomeSectionProps) {
  if (data.services.length === 0) return null;
  const rowAction = extraStr(copy, "rowAction");

  return (
    <HomeSection
      tone="paper"
      labelledBy={copy.title ? "services-heading" : undefined}
      label={copy.kicker || undefined}
    >
      <HomeHeading id="services-heading" copy={copy} />
      <ul className="grid gap-x-8 gap-y-12 md:grid-cols-3" data-reveal>
        {data.services.slice(0, SERVICE_LIMIT).map((service) => {
          const Icon = service.iconName ? getLucideIcon(service.iconName) : Briefcase;
          const image = service.imageUrl?.trim() ?? "";
          return (
            <li key={service.serviceId}>
              <Link href="/services" className="group flex h-full flex-col outline-none">
                {image ? (
                  <div className="relative mb-5 aspect-[4/3] overflow-hidden rounded-md bg-(--h-tint)">
                    <HomeImage
                      src={image}
                      alt=""
                      sizes="(min-width: 768px) 33vw, 100vw"
                      className="transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
                    />
                  </div>
                ) : null}
                <div className="flex flex-1 flex-col gap-3 border-t border-(--h-line) pt-5">
                  {image ? null : <Icon className="size-6 text-primary" aria-hidden />}
                  <h3 className="h-display text-2xl transition-colors group-hover:text-primary group-focus-visible:text-primary motion-reduce:transition-none">
                    {service.title}
                  </h3>
                  {service.description ? (
                    <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                      {service.description}
                    </p>
                  ) : null}
                  {rowAction ? (
                    <span className="h-mono mt-auto inline-flex min-h-11 items-center gap-2 pt-2 text-primary">
                      {rowAction}
                      <ArrowUpRight
                        className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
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
