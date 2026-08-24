"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Briefcase,
  GraduationCap,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CatalogHero } from "@/components/catalog/catalog-hero";
import { CatalogEmpty } from "@/components/catalog/catalog-empty";
import {
  CatalogListingCard,
  CatalogPrice,
} from "@/components/catalog/catalog-listing-card";
import {
  catalogContainerClass,
  catalogDarkOutlineClass,
  catalogGridClass,
  catalogHeaderGapClass,
  catalogSectionClass,
} from "@/components/catalog/catalog-ui";
import { useInstructors } from "@/lib/hooks/use-cms";
import { useBatches } from "@/lib/hooks/use-batches";
import { cn } from "@/lib/utils";

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export default function InstructorDetailPage() {
  const params = useParams();
  const userId = typeof params.slug === "string" ? params.slug : "";

  const { data: instructors, isLoading: loadingInstructors } = useInstructors();
  const instructor = instructors?.find((i) => i.userId === userId);

  const { data: batchesData } = useBatches(
    { instructorId: userId, limit: 20 },
    !!userId,
  );
  const courses = batchesData?.data ?? [];

  if (loadingInstructors) {
    return (
      <main>
        <div className="h-44 animate-pulse bg-foreground/10 md:h-52" />
        <section className="py-8">
          <div className="container mx-auto max-w-3xl space-y-3 px-4">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-24 w-full" />
          </div>
        </section>
      </main>
    );
  }

  if (!instructor) {
    return (
      <main>
        <CatalogHero
          eyebrow="The faculty"
          title="Instructor"
          subtitle="This profile is no longer available."
        />
        <section className="py-12 md:py-14">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <CatalogEmpty
              icon={<Users className="size-5" />}
              title="Instructor not found"
              description="The instructor you're looking for doesn't exist or has been removed."
              action={
                <Button asChild variant="outline" size="sm" className="h-9 rounded-full">
                  <Link href="/instructors">
                    <ArrowLeft className="mr-1 size-3.5" />
                    Back to instructors
                  </Link>
                </Button>
              }
            />
          </div>
        </section>
      </main>
    );
  }

  const specialty =
    instructor.expertise?.[0] ?? instructor.experience ?? "Faculty";

  return (
    <main>
      <CatalogHero
        eyebrow="The faculty"
        title={instructor.name}
        subtitle={instructor.experience ?? specialty}
        image="/images/landing/classroom-2.jpg"
        actions={
          <div className="flex flex-wrap gap-3">
            <Button
              asChild
              size="lg"
              variant="outline"
              className={catalogDarkOutlineClass}
            >
              <Link href="/instructors">
                <ArrowLeft className="size-4" />
                All instructors
              </Link>
            </Button>
            {courses.length > 0 ? (
              <Button asChild size="lg" className="h-10 rounded-full px-5">
                <Link href="#courses">
                  View batches
                  <ArrowUpRight className="size-4" />
                </Link>
              </Button>
            ) : null}
          </div>
        }
        aside={
          <div className="relative overflow-hidden rounded-xl border border-white/12 bg-background/8 p-3.5 backdrop-blur-md">
            <div className="flex items-center gap-3">
              {instructor.avatarUrl ? (
                <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-muted">
                  <Image
                    src={instructor.avatarUrl}
                    alt={instructor.name}
                    fill
                    className="object-cover"
                    sizes="64px"
                    unoptimized={instructor.avatarUrl.startsWith("http")}
                  />
                </div>
              ) : (
                <div className="flex size-16 shrink-0 items-center justify-center rounded-lg bg-background/15">
                  <span className="font-display text-xl font-medium text-background/80">
                    {getInitials(instructor.name)}
                  </span>
                </div>
              )}
              <div className="min-w-0">
                <p className="font-display text-[11px] italic tracking-wide text-background/65">
                  {specialty}
                </p>
                <div className="mt-1.5 flex flex-col gap-1 text-[11px] text-background/75">
                  {instructor.experience ? (
                    <span className="flex items-center gap-1.5">
                      <Briefcase className="size-3 shrink-0" />
                      <span className="truncate">{instructor.experience}</span>
                    </span>
                  ) : null}
                  {instructor.education ? (
                    <span className="flex items-center gap-1.5">
                      <GraduationCap className="size-3 shrink-0" />
                      <span className="truncate">{instructor.education}</span>
                    </span>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        }
      />

      <section className="border-b border-border bg-muted/20 lg:hidden">
        <div className={catalogContainerClass}>
          <div className="flex items-center gap-3 py-4">
            {instructor.avatarUrl ? (
              <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-muted">
                <Image
                  src={instructor.avatarUrl}
                  alt={instructor.name}
                  fill
                  className="object-cover"
                  sizes="56px"
                  unoptimized={instructor.avatarUrl.startsWith("http")}
                />
              </div>
            ) : (
              <div className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-foreground/10">
                <span className="font-display text-lg font-medium text-foreground/70">
                  {getInitials(instructor.name)}
                </span>
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                {specialty}
              </p>
              <div className="mt-1 flex flex-col gap-0.5 text-xs text-muted-foreground">
                {instructor.experience ? (
                  <span className="flex items-center gap-1.5">
                    <Briefcase className="size-3 shrink-0" />
                    {instructor.experience}
                  </span>
                ) : null}
                {instructor.education ? (
                  <span className="flex items-center gap-1.5">
                    <GraduationCap className="size-3 shrink-0" />
                    {instructor.education}
                  </span>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </section>

      {(instructor.bio ||
        (instructor.expertise && instructor.expertise.length > 0)) && (
        <section className={catalogSectionClass}>
          <div className={catalogContainerClass}>
            <div className="mx-auto max-w-3xl">
              {instructor.bio ? (
                <div>
                  <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                    <span className="font-display text-base italic text-primary">
                      01
                    </span>
                    <span className="inline-block h-px w-8 bg-border" />
                    About
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {instructor.bio}
                  </p>
                </div>
              ) : null}

              {instructor.expertise && instructor.expertise.length > 0 ? (
                <div className={instructor.bio ? "mt-8" : undefined}>
                  <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                    <span className="font-display text-base italic text-primary">
                      {instructor.bio ? "02" : "01"}
                    </span>
                    <span className="inline-block h-px w-8 bg-border" />
                    Expertise
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {instructor.expertise.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full border border-border px-3 py-1 text-xs font-medium text-foreground"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </section>
      )}

      {courses.length > 0 ? (
        <section
          id="courses"
          className={cn("border-t border-border bg-muted/30", catalogSectionClass)}
        >
          <div className={catalogContainerClass}>
            <div className={catalogHeaderGapClass}>
              <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                <span className="font-display text-base italic text-primary">
                  Batches
                </span>
                <span className="inline-block h-px w-8 bg-border" />
                Taught here
              </div>
              <h2 className="font-display mt-3 text-2xl font-medium leading-[1.05] tracking-tight sm:text-3xl">
                Batches by {instructor.name}
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {courses.length} batch{courses.length !== 1 ? "es" : ""}{" "}
                available
              </p>
            </div>

            <div className={catalogGridClass}>
              {courses.map((course) => (
                <CatalogListingCard
                  key={course.batchId}
                  href={`/batches/${course.slug}`}
                  title={course.title}
                  thumbnail={course.thumbnail}
                  placeholderIcon={BookOpen}
                  eyebrow={course.targetExam ?? undefined}
                  price={
                    <CatalogPrice
                      price={course.price}
                      currency={course.currency}
                      compareAtPrice={course.compareAtPrice}
                    />
                  }
                />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className={cn(catalogSectionClass, "pb-10 md:pb-12")}>
        <div className={catalogContainerClass}>
          <div className="relative overflow-hidden rounded-xl border border-white/10 bg-foreground p-5 text-background sm:p-6">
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
                <p className="font-display text-xs italic tracking-wide text-background/70">
                  Ready to learn
                </p>
                <h2 className="font-display mt-2 text-xl font-medium leading-tight sm:text-2xl">
                  Browse batches on <em className="text-primary">grotutor</em>
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-background/78">
                  Explore live cohorts and recorded courses — including those
                  taught by {instructor.name}.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  asChild
                  size="lg"
                  className="h-10 rounded-full bg-background px-5 text-foreground hover:bg-background/95"
                >
                  <Link href="/batches">Browse batches</Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className={catalogDarkOutlineClass}
                >
                  <Link href="/instructors">All instructors</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
