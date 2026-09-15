"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CatalogHero } from "@/components/catalog/catalog-hero";
import { CatalogEmpty } from "@/components/catalog/catalog-empty";
import { CatalogToolbar } from "@/components/catalog/catalog-toolbar";
import { CatalogInstructorCard } from "@/components/catalog/catalog-instructor-card";
import { CatalogCardSkeleton } from "@/components/catalog/catalog-listing-card";
import {
  catalogContainerClass,
  catalogGridClass,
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
        eyebrow="Learn from the Best"
        title="Our Instructors"
        subtitle="Meet our team of expert instructors — industry leaders, researchers, and educators who are passionate about helping you succeed."
        actions={
          <Button asChild size="sm" variant="outline" className="h-8 rounded-lg">
            <Link href="/become-teacher">Teach with us</Link>
          </Button>
        }
      />

      <CatalogToolbar
        leading={
          <p className="text-sm text-muted-foreground">
            <span className="font-mono text-base text-foreground">
              {filtered.length}
            </span>{" "}
            instructor{filtered.length === 1 ? "" : "s"}
            {query ? (
              <span>
                {" "}
                matching{" "}
                <span className="text-foreground">&ldquo;{search.trim()}&rdquo;</span>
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
                className="grid size-5 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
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
            <div className={catalogGridClass}>
              {Array.from({ length: 6 }).map((_, i) => (
                <CatalogCardSkeleton key={i} />
              ))}
            </div>
          ) : filtered.length > 0 ? (
            <div className={catalogGridClass}>
              {filtered.map((instructor) => (
                <CatalogInstructorCard
                  key={instructor.profileId}
                  href={`/instructors/${instructor.userId}`}
                  name={instructor.name}
                  specialty={
                    instructor.expertise?.[0] ??
                    instructor.experience ??
                    "Faculty"
                  }
                  avatarUrl={instructor.avatarUrl}
                />
              ))}
            </div>
          ) : (
            <CatalogEmpty
              icon={<Users className="size-5" />}
              title="No instructors yet."
              description={
                query
                  ? "No faculty match that search."
                  : "When instructors are published, they will appear here."
              }
              action={
                query ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-9 rounded-lg"
                    onClick={() => setSearch("")}
                  >
                    Clear search
                  </Button>
                ) : (
                  <Button asChild size="sm" className="h-9 rounded-lg">
                    <Link href="/become-teacher">Become an instructor</Link>
                  </Button>
                )
              }
            />
          )}
        </div>
      </section>

      <section className="pb-10">
        <div className={catalogContainerClass}>
          <div className="flex flex-col items-start justify-between gap-4 rounded-lg border border-border bg-card p-5 sm:flex-row sm:items-center">
            <div className="max-w-xl">
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                For educators
              </p>
              <h2 className="mt-1 text-lg font-semibold tracking-tight">
                Want to Teach on grotutor?
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Share your expertise with thousands of students and earn on your
                own terms.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm" className="h-9 rounded-lg px-4">
                <Link href="/become-teacher">Become an Instructor</Link>
              </Button>
              <Button asChild size="sm" variant="outline" className="h-9 rounded-lg">
                <Link href="/courses">Browse courses</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
