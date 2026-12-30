import Link from "next/link";
import { letterMark } from "@/components/catalog/letter-mark";
import { SecureImage } from "@/components/ui/secure-image";
import type { HomeSectionProps } from "../home-data";
import { HomeHeading, HomeSection } from "../primitives";

export function HomeInstructors({ data, copy }: HomeSectionProps) {
  const preview = data.instructors.slice(0, 4);
  if (preview.length === 0) return null;

  return (
    <HomeSection
      tone="paper"
      labelledBy={copy.title ? "instructors-heading" : undefined}
      label="Instructors"
    >
      <HomeHeading id="instructors-heading" copy={copy} tone="paper" />
      <ul data-reveal className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-6">
        {preview.map((person) => {
          const expertise = person.expertise?.join(" · ") ?? "";
          return (
            <li key={person.profileId}>
              <Link
                href={`/instructors/${person.userId}`}
                className="group block outline-none"
              >
                <div className="relative aspect-[3/4] overflow-hidden rounded-md bg-(--h-tint)">
                  {person.avatarUrl ? (
                    <SecureImage
                      src={person.avatarUrl}
                      alt=""
                      fallbackInitials={letterMark(person.name)}
                      className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none"
                    />
                  ) : (
                    <span
                      className="h-display absolute inset-0 grid place-items-center text-6xl text-muted-foreground md:text-7xl"
                      aria-hidden
                    >
                      {letterMark(person.name)}
                    </span>
                  )}
                </div>
                <h3 className="h-display mt-4 text-2xl group-focus-visible:underline group-hover:underline">
                  {person.name}
                </h3>
                {expertise ? <p className="h-mono mt-2 leading-relaxed text-primary">{expertise}</p> : null}
                {person.experience ? (
                  <p className="mt-1 text-sm text-muted-foreground">{person.experience}</p>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </HomeSection>
  );
}
