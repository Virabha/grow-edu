import Link from "next/link";
import type { Category } from "@/lib/api/services/categories";
import { extraStr, idList } from "@/lib/home-copy";
import { cn } from "@/lib/utils";
import { SubjectArt, subjectKind, subjectTone } from "../course-cover";
import type { HomeSectionProps } from "../home-data";
import { canOptimize } from "../media-url";
import { HomeHeading, HomeSection } from "../primitives";
import { QuietImage } from "../quiet-image";

export function HomeCategories({ data, copy }: HomeSectionProps) {
  const parents = data.categories.filter((category) => !category.parentCategoryId);
  const picked = idList(copy, "categoryIds");
  const categories = picked.length
    ? picked
        .map((id) => parents.find((category) => category.categoryId === id))
        .filter((category): category is Category => Boolean(category))
    : parents;
  if (categories.length === 0) return null;

  const compact = extraStr(copy, "cardStyle") === "compact";
  const rowAction = extraStr(copy, "rowAction");
  const headingCopy = copy.actionHref && !copy.actionLabel ? { ...copy, actionLabel: "See all" } : copy;

  return (
    <HomeSection labelledBy={copy.title ? "categories-heading" : undefined} label="Categories">
      <HomeHeading id="categories-heading" copy={headingCopy} />
      <ul
        className={cn("h-tilt grid gap-3 sm:grid-cols-2 sm:gap-5", categories.length % 4 === 0 ? "lg:grid-cols-4" : "lg:grid-cols-3")}
      >
        {categories.map((category) => {
          const detail = category.description || rowAction;
          const kind = subjectKind(category.name);
          const image = category.imageUrl?.trim() ?? "";
          return (
            <li key={category.categoryId}>
              <Link
                href={`/batches?category=${category.categoryId}`}
                style={subjectTone(kind)}
                className={cn(
                  "group relative isolate flex h-full flex-col justify-between gap-10 overflow-hidden rounded-[28px] p-6 outline-none transition-transform duration-200 hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none motion-reduce:hover:translate-y-0 md:p-7",
                  compact ? "min-h-40" : "min-h-[23rem] md:min-h-[32rem]",
                )}
              >
                <span className={cn("absolute -z-10", compact ? "-right-3 -bottom-3 w-32" : "right-[-8%] bottom-[2%] w-[82%]")}>
                  <SubjectArt
                    kind={kind}
                    sizes="(min-width: 1024px) 28vw, 80vw"
                    className="h-auto w-full transition-transform duration-500 ease-out group-hover:-translate-y-3 group-hover:scale-110 group-hover:-rotate-6 motion-reduce:transition-none"
                  />
                </span>
                {image ? (
                  <QuietImage
                    src={image}
                    sizes="(min-width: 1024px) 33vw, 100vw"
                    optimized={canOptimize(image)}
                    className="absolute inset-0 -z-10 size-full object-cover"
                    overlayClassName="h-photo-veil absolute inset-0 -z-10 bg-(--h-night)/65"
                  />
                ) : null}
                <h3 className={cn("h-display max-w-[14ch]", compact ? "text-2xl" : "text-3xl md:text-5xl", image && "group-has-[.h-photo-veil]:text-white")}>
                  {category.name}
                </h3>
                <span className={cn("max-w-[60%] text-sm leading-snug font-semibold", image && "group-has-[.h-photo-veil]:text-white")}>
                  {typeof category.coursesCount === "number" ? (
                    <span className="block font-semibold">
                      {category.coursesCount} {category.coursesCount === 1 ? "course" : "courses"}
                    </span>
                  ) : null}
                  {detail}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </HomeSection>
  );
}
