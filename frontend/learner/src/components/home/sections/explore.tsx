import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SubjectArt, subjectKind, subjectTone } from "../course-cover";
import type { HomeSectionProps } from "../home-data";
import { HomeHeading, HomeSection } from "../primitives";

export function HomeExplore({ data, copy }: HomeSectionProps) {
  if (data.explore.length === 0) return null;

  return (
    <HomeSection labelledBy={copy.title ? "explore-heading" : undefined} label={copy.kicker || undefined}>
      <HomeHeading id="explore-heading" copy={copy} />
      <ul className="h-tilt grid gap-3 sm:gap-5 md:grid-cols-3">
        {data.explore.map((tile) => (
          <li key={tile.href}>
            <Link
              href={tile.href}
              style={subjectTone(subjectKind(tile.title))}
              className="group relative isolate flex h-full min-h-72 md:min-h-96 flex-col justify-between gap-8 overflow-hidden rounded-[28px] p-6 outline-none transition-transform duration-200 hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none motion-reduce:hover:translate-y-0 md:p-7"
            >
              <SubjectArt
                kind={subjectKind(tile.title)}
                sizes="(min-width: 768px) 22vw, 60vw"
                className="absolute -right-4 -bottom-4 -z-10 h-auto w-[62%] transition-transform duration-500 ease-out group-hover:scale-110 group-hover:-rotate-6 motion-reduce:transition-none"
              />
              <div>
                {tile.mark ? <p className="mb-2 text-sm font-semibold">{tile.mark}</p> : null}
                <h3 className="h-display text-3xl md:text-4xl">{tile.title}</h3>
                {tile.detail ? <p className="mt-2 text-sm font-medium">{tile.detail}</p> : null}
              </div>
              {tile.actionLabel ? (
                <span className="inline-flex items-center gap-2 text-sm font-semibold">
                  {tile.actionLabel}
                  <ArrowRight
                    className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                    aria-hidden
                  />
                </span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </HomeSection>
  );
}
