"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowUpRight, Search, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { CatalogHero } from "@/components/catalog/catalog-hero";
import { CatalogEmpty } from "@/components/catalog/catalog-empty";
import { CatalogToolbar } from "@/components/catalog/catalog-toolbar";
import { CatalogInstructorCard } from "@/components/catalog/catalog-instructor-card";
import {
  catalogContainerClass,
  catalogDarkOutlineClass,
  catalogInstructorGridClass,
  catalogSearchClass,
  catalogSearchInputClass,
  catalogSectionClass,
} from "@/components/catalog/catalog-ui";
import { useInstructors } from "@/lib/hooks/use-cms";
import { cn } from "@/lib/utils";

export default function InstructorsPage() {
  const { data: instructors, isLoading } = useInstructors();
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();

  const filtered = useMemo(() => {
    const list = instructors ?? [];
    if (!query) return list;
    return list.filter((person) => {
      const haystack = [
        person.name,
        person.experience,
        person.education,
        ...(person.expertise ?? []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [instructors, query]);

  return (
    <main className="bg-background">
      <CatalogHero
        eyebrow="The faculty"
        title={
          <>
            Practitioners. Researchers.{" "}
            <em className="text-primary">Teachers.</em>
          </>
        }
        subtitle="Every mentor on grotutor has shipped, built, or trained in the field they teach."
        actions={
          <Button
            asChild
            size="lg"
            variant="outline"
            className={catalogDarkOutlineClass}
          >
            <Link href="/become-teacher">Teach with us</Link>
          </Button>
        }
      />

      <CatalogToolbar
        leading={
          <p className="text-sm text-muted-foreground">
            <span className="font-display text-base text-foreground">
              {filtered.length}
            </span>{" "}
            instructor{filtered.length === 1 ? "" : "s"}
            {query ? (
              <span>
                {" "}
                matching{" "}
                <span className="text-foreground">
                  &ldquo;{search.trim()}&rdquo;
                </span>
              </span>
            ) : null}
          </p>
        }
        trailing={
          <form
            className={cn(catalogSearchClass, "w-full sm:w-44")}
            onSubmit={(e) => e.preventDefault()}
            role="search"
          >
            <Search className="size-3.5 shrink-0 text-muted-foreground" />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search faculty…"
              aria-label="Search instructors"
              className={catalogSearchInputClass}
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="grid size-5 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-3" />
              </button>
            ) : null}
          </form>
        }
      />

      <section className={catalogSectionClass}>
        <div className={catalogContainerClass}>
          {isLoading ? (
            <div className={catalogInstructorGridClass}>
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="aspect-[4/5] rounded-xl" />
              ))}
            </div>
          ) : filtered.length > 0 ? (
            <div className={catalogInstructorGridClass}>
              {filtered.map((instructor, i) => (
                <motion.div
                  key={instructor.profileId}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.35, delay: i * 0.04 }}
                >
                  <CatalogInstructorCard
                    href={`/instructors/${instructor.userId}`}
                    name={instructor.name}
                    specialty={
                      instructor.expertise?.[0] ??
                      instructor.experience ??
                      "Faculty"
                    }
                    avatarUrl={instructor.avatarUrl}
                  />
                </motion.div>
              ))}
            </div>
          ) : (
            <CatalogEmpty
              icon={<Users className="size-5" />}
              title="No instructors yet."
              description={
                query
                  ? "No faculty match that search."
                  : "Check back soon — applications are reviewed weekly."
              }
              action={
                query ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-9 rounded-full"
                    onClick={() => setSearch("")}
                  >
                    Clear search
                  </Button>
                ) : (
                  <Button asChild size="sm" className="h-9 rounded-full">
                    <Link href="/become-teacher">Become an instructor</Link>
                  </Button>
                )
              }
            />
          )}
        </div>
      </section>

      <section className="pb-12 md:pb-14">
        <div className={catalogContainerClass}>
          <div className="relative overflow-hidden rounded-xl border border-white/10 bg-foreground p-6 text-background sm:p-8">
            <Image
              src="/images/landing/study-1.jpg"
              alt=""
              fill
              className="object-cover opacity-25"
              sizes="100vw"
            />
            <div className="absolute inset-0 bg-gradient-to-br from-foreground/85 via-foreground/65 to-foreground/45" />
            <div className="relative flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-xl">
                <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-background/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-background/80 backdrop-blur-md">
                  <span className="inline-block h-px w-6 bg-background/30" />
                  A note for educators
                </p>
                <h2 className="font-display mt-3 text-2xl font-medium leading-tight sm:text-3xl">
                  Want to teach on <em className="text-primary">grotutor?</em>
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-background/78">
                  Share your expertise with a cohort. We handle the platform —
                  you teach what you know best.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  asChild
                  size="lg"
                  className="h-10 rounded-full bg-background px-5 text-foreground hover:bg-background/95"
                >
                  <Link href="/become-teacher">
                    Become an instructor
                    <ArrowUpRight className="size-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className={catalogDarkOutlineClass}
                >
                  <Link href="/courses">Browse courses</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
