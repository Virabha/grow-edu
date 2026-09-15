"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { MarketingSection } from "@/components/landing/marketing-section";
import { letterTileClass } from "@/components/catalog/catalog-ui";
import { letterMark } from "@/components/catalog/letter-mark";
import type { AboutDirector, AboutEmployee } from "@/lib/cms-content";
import type { PageChrome } from "@/lib/public-content";
import { cn } from "@/lib/utils";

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
    <MarketingSection
      id="about-people"
      className="scroll-mt-[7.5rem]"
      eyebrow={chrome.aboutLeadershipKicker || undefined}
      title={chrome.aboutLeadershipTitle || undefined}
    >
      {directors.length > 0 ? (
        <ul className="grid gap-2">
          {directors.map((dir, i) => (
            <motion.li
              key={`${dir.name}-${dir.designation}-${i}`}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.4, delay: i * 0.05 }}
            >
              <article className="rounded-md border border-border bg-card p-4 sm:p-5">
                <div className="flex gap-3 sm:gap-4">
                  {dir.photoUrl ? (
                    <Image
                      src={dir.photoUrl}
                      alt=""
                      width={96}
                      height={96}
                      className="size-16 shrink-0 rounded-md object-cover sm:size-20"
                      unoptimized={dir.photoUrl.startsWith("http")}
                    />
                  ) : (
                    <span
                      className={cn(
                        letterTileClass,
                        "size-16 text-sm sm:size-20 sm:text-base",
                      )}
                    >
                      {letterMark(dir.name)}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    {dir.name ? (
                      <h3 className="font-display text-base font-semibold tracking-tight text-foreground sm:text-lg">
                        {dir.name}
                      </h3>
                    ) : null}
                    {dir.designation ? (
                      <p className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.12em] text-primary">
                        {dir.designation}
                      </p>
                    ) : null}
                    {dir.bio ? (
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {dir.bio}
                      </p>
                    ) : null}
                  </div>
                </div>
              </article>
            </motion.li>
          ))}
        </ul>
      ) : null}

      {employees.length > 0 ? (
        <ul
          className={cn(
            "grid gap-2 sm:grid-cols-2 lg:grid-cols-3",
            directors.length > 0 && "mt-2",
          )}
        >
          {employees.map((person, i) => (
            <motion.li
              key={`${person.designation}-${person.name}-${i}`}
              initial={{ opacity: 0, y: 8 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-32px" }}
              transition={{ duration: 0.3, delay: i * 0.03 }}
              className="rounded-md border border-border bg-card px-3 py-2.5"
            >
              {person.designation ? (
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                  {person.designation}
                </p>
              ) : null}
              {person.name ? (
                <p className="text-sm font-medium text-foreground">{person.name}</p>
              ) : null}
            </motion.li>
          ))}
        </ul>
      ) : null}
    </MarketingSection>
  );
}
