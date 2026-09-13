"use client";

import { useInstructors } from "@/lib/hooks/use-cms";
import { CatalogInstructorCard } from "@/components/catalog/catalog-instructor-card";
import { catalogContainerClass, catalogGridClass } from "@/components/catalog/catalog-ui";
import { CatalogCardSkeleton } from "@/components/catalog/catalog-listing-card";
import { SectionHeading, TextLink } from "./section-heading";

export function InstructorsSection() {
  const { data: instructors = [], isLoading } = useInstructors();

  if (!isLoading && instructors.length === 0) return null;

  return (
    <section className="bg-background py-5" aria-labelledby="instructors-heading">
      <div className={catalogContainerClass}>
        <SectionHeading
          id="instructors-heading"
          kicker="Faculty"
          title="Instructors"
          action={<TextLink href="/instructors">All instructors</TextLink>}
        />

        {isLoading ? (
          <div className={catalogGridClass}>
            {[1, 2, 3, 4].map((i) => (
              <CatalogCardSkeleton key={i} />
            ))}
          </div>
        ) : (
          <div className={catalogGridClass}>
            {instructors.slice(0, 8).map((person) => (
              <CatalogInstructorCard
                key={person.profileId}
                href={`/instructors/${person.userId}`}
                name={person.name}
                specialty={person.expertise?.[0] ?? "Faculty"}
                avatarUrl={person.avatarUrl}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
