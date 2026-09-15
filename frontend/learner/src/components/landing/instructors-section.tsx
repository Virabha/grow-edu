import { CatalogInstructorCard } from "@/components/catalog/catalog-instructor-card";
import { catalogGridClass } from "@/components/catalog/catalog-ui";
import { getPublicInstructors, getHomeSections } from "@/lib/public-content";
import { homeCopy } from "@/lib/home-copy";
import { LandingSection } from "./landing-section";
import { CopyHeading } from "./section-heading";

export async function InstructorsSection() {
  const [instructors, sections] = await Promise.all([
    getPublicInstructors(),
    getHomeSections(),
  ]);
  if (instructors.length === 0) return null;
  const copy = homeCopy(sections, "instructors");
  const preview = instructors.slice(0, 4);

  return (
    <LandingSection labelledBy={copy.title ? "instructors-heading" : undefined}>
      <CopyHeading id="instructors-heading" copy={copy} />
      <div className={catalogGridClass}>
        {preview.map((person) => (
          <CatalogInstructorCard
            key={person.profileId}
            href={`/instructors/${person.userId}`}
            name={person.name}
            specialty={person.expertise?.[0] ?? person.experience ?? ""}
            avatarUrl={person.avatarUrl}
          />
        ))}
      </div>
    </LandingSection>
  );
}
