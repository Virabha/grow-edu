import Image from "next/image";
import type { AboutDirector, AboutEmployee } from "@/lib/cms-content";
import type { PageChrome } from "@/lib/public-content";
import {
  catalogContainerClass,
  catalogSectionClass,
  letterTileClass,
} from "@/components/catalog/catalog-ui";
import { letterMark } from "@/components/catalog/letter-mark";
import { SectionHeading } from "@/components/landing/section-heading";

export function AboutPeople({
  directors,
  employees,
  chrome,
}: {
  directors: AboutDirector[];
  employees: AboutEmployee[];
  chrome: PageChrome;
}) {
  if (directors.length === 0 && employees.length === 0) return null;

  return (
    <section className={catalogSectionClass}>
      <div className={catalogContainerClass}>
        <SectionHeading
          kicker={chrome.aboutLeadershipKicker || undefined}
          title={chrome.aboutLeadershipTitle || undefined}
        />
        {directors.length > 0 ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {directors.map((dir, i) => (
              <article
                key={`${dir.name}-${dir.designation}-${i}`}
                className="rounded-md border border-border bg-card p-3"
              >
                <div className="flex items-center gap-3">
                  {dir.photoUrl ? (
                    <Image
                      src={dir.photoUrl}
                      alt=""
                      width={40}
                      height={40}
                      className="size-10 shrink-0 rounded-md object-cover"
                      unoptimized={dir.photoUrl.startsWith("http")}
                    />
                  ) : (
                    <span className={letterTileClass}>{letterMark(dir.name)}</span>
                  )}
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-medium">{dir.name}</h3>
                    {dir.designation ? (
                      <p className="truncate font-mono text-[11px] text-muted-foreground">
                        {dir.designation}
                      </p>
                    ) : null}
                  </div>
                </div>
                {dir.bio ? (
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {dir.bio}
                  </p>
                ) : null}
              </article>
            ))}
          </div>
        ) : null}
        {employees.length > 0 ? (
          <ul className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {employees.map((e, i) => (
              <li
                key={`${e.designation}-${e.name}-${i}`}
                className="rounded-md border border-border bg-card px-3 py-2.5"
              >
                {e.designation ? (
                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                    {e.designation}
                  </p>
                ) : null}
                <p className="text-sm font-medium">{e.name}</p>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
