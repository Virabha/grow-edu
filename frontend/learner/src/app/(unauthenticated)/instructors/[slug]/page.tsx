"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowUpRight,
  Briefcase,
  GraduationCap,
  Users,
} from "lucide-react";
import { BackLink } from "@/components/layout/back-link";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { MarketingHero } from "@/components/landing/marketing-hero";
import { CatalogEmpty } from "@/components/catalog/catalog-empty";
import {
  CatalogListingCard,
  CatalogPrice,
} from "@/components/catalog/catalog-listing-card";
import {
  catalogContainerClass,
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
          <div className="container max-w-3xl space-y-3 px-4">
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
        <MarketingHero
          tone="pink"
          art={["talk"]}
          eyebrow="The faculty"
          title="Instructor"
          subtitle="This profile is no longer available."
        />
        <section className="py-8">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <CatalogEmpty
              icon={<Users className="size-5" />}
              title="Instructor not found"
              description="The instructor you're looking for doesn't exist or has been removed."
              action={<BackLink href="/instructors">Back to instructors</BackLink>}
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
      <MarketingHero
          tone="pink"
          art={["talk"]}
        eyebrow="The faculty"
        title={instructor.name}
        subtitle={instructor.experience ?? specialty}
      >
        <div className="mt-5">
          <div className="flex flex-wrap gap-2">
            <BackLink href="/instructors">All instructors</BackLink>
            {courses.length > 0 ? (
              <Button asChild size="sm" className="h-8 rounded-lg px-4">
                <Link href="#courses">
                  View batches
                  <ArrowUpRight className="size-4" />
                </Link>
              </Button>
            ) : null}
          </div>
        </div>
      </MarketingHero>

      <section className="bg-card">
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
              <p className="text-xs font-semibold text-muted-foreground">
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
            <div className="max-w-3xl">
              {instructor.bio ? (
                <div>
                  <p className="text-xs font-semibold text-muted-foreground">
                    About
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {instructor.bio}
                  </p>
                </div>
              ) : null}

              {instructor.expertise && instructor.expertise.length > 0 ? (
                <div className={instructor.bio ? "mt-6" : undefined}>
                  <p className="text-xs font-semibold text-muted-foreground">
                    Expertise
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {instructor.expertise.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md border border-border px-2 py-0.5 text-xs font-medium text-foreground"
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
              <p className="text-xs font-semibold text-muted-foreground">
                Taught here
              </p>
              <h2 className="h-display mt-1 text-3xl md:text-5xl">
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
                  key={course.slug}
                  href={`/batches/${course.slug}`}
                  title={course.title}
                    thumbnail={course.thumbnail}
                  eyebrow={course.targetExam ?? undefined}
                  price={
                    course.price !== undefined ? (
                      <CatalogPrice
                        price={course.price}
                        currency={course.currency ?? "INR"}
                        compareAtPrice={course.compareAtPrice}
                      />
                    ) : (
                      <span className="text-xs text-muted-foreground">View details</span>
                    )
                  }
                />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className={catalogSectionClass}>
        <div className={catalogContainerClass}>
          <div className="flex flex-col items-start justify-between gap-4 rounded-[22px] bg-(--h-tint) p-6 sm:flex-row md:p-8 sm:items-center">
            <div className="max-w-xl">
              <p className="text-xs font-semibold text-muted-foreground">
                Ready to learn
              </p>
              <h2 className="h-display mt-1 text-2xl md:text-4xl">
                Browse batches on grotutor
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Live cohorts and recorded courses — including those taught by {instructor.name}.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm" className="h-9 rounded-lg px-4">
                <Link href="/batches">Browse batches</Link>
              </Button>
              <Button asChild size="sm" variant="outline" className="h-9 rounded-lg">
                <Link href="/instructors">All instructors</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
