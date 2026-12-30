import Link from "next/link";
import { CourseCover, subjectKind, subjectTone } from "@/components/home/course-cover";
import { catalogContainerClass } from "@/components/catalog/catalog-ui";
import { cn } from "@/lib/utils";

export function CatalogDetailHero({
  parent,
  title,
  eyebrow,
  description,
  credit,
  thumbnail,
  chips,
}: {
  parent: { href: string; label: string };
  title: string;
  eyebrow?: string | null;
  description?: string | null;
  credit?: string | null;
  thumbnail?: string | null;
  chips: string[];
}) {
  return (
    <header style={subjectTone(subjectKind(title))} className="shrink-0 overflow-hidden">
      <div
        className={cn(
          catalogContainerClass,
          "grid items-center gap-5 py-6 md:grid-cols-[minmax(0,1fr)_18rem] md:gap-10 md:py-8 lg:grid-cols-[minmax(0,1fr)_24rem]",
        )}
      >
        <div className="min-w-0">
          <nav aria-label="Breadcrumb" className="text-sm font-medium">
            <ol className="flex flex-wrap items-center gap-1.5">
              <li>
                <Link href="/" className="underline-offset-4 hover:underline">
                  Home
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li>
                <Link href={parent.href} className="underline-offset-4 hover:underline">
                  {parent.label}
                </Link>
              </li>
            </ol>
          </nav>
          {eyebrow ? <p className="mt-4 text-sm font-semibold">{eyebrow}</p> : null}
          <h1 className="h-display h-poster mt-3 text-[clamp(2.125rem,4.6vw,4rem)] break-words">{title}</h1>
          {description ? <p className="mt-4 max-w-2xl text-base leading-relaxed md:text-lg">{description}</p> : null}
          {credit ? <p className="mt-3 text-sm font-semibold">{credit}</p> : null}
          {chips.length > 0 ? (
            <ul className="mt-4 flex flex-wrap gap-2">
              {chips.map((chip) => (
                <li key={chip} className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-(--h-night)">
                  {chip}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <CourseCover
          title={title}
          image={thumbnail}
          sizes="(min-width: 1024px) 24rem, (min-width: 768px) 18rem, 100vw"
          artSizes="24rem"
          className={cn("aspect-[4/3] w-full rounded-[22px]", !thumbnail && "max-md:hidden")}
        />
      </div>
    </header>
  );
}
