import Link from "next/link";
import type { Category } from "@/lib/api/services/categories";
import { extraStr, idList } from "@/lib/home-copy";
import { cn } from "@/lib/utils";
import type { HomeSectionProps } from "../home-data";
import { HomeHeading, HomeSection } from "../primitives";
import { QuietImage } from "../quiet-image";

function CategoryTile({
  category,
  lead,
  rowAction,
}: {
  category: Category;
  lead: boolean;
  rowAction: string;
}) {
  const detail = category.description || rowAction;
  const count = typeof category.coursesCount === "number" ? category.coursesCount : null;

  return (
    <Link
      href={`/batches?category=${category.categoryId}`}
      className={cn(
        "group relative isolate flex flex-col justify-end overflow-hidden rounded-md bg-(--h-ink-soft) text-(--h-on-ink) outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        lead ? "col-span-2 md:col-span-6 md:row-span-2" : "col-span-1 md:col-span-3",
      )}
    >
      {category.imageUrl ? (
        <>
          <QuietImage
            src={category.imageUrl}
            className="absolute inset-0 -z-10 size-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none"
          />
          <div
            className="absolute inset-0 -z-10 bg-gradient-to-t from-(--h-ink) via-(--h-ink)/40 to-transparent"
            aria-hidden
          />
        </>
      ) : null}
      <div className="flex flex-col gap-2 p-4 md:p-6">
        {count !== null ? (
          <span className="h-mono text-(--h-on-ink-muted)">
            {count} {count === 1 ? "course" : "courses"}
          </span>
        ) : null}
        <h3
          className={cn(
            "h-display line-clamp-3",
            lead ? "text-4xl md:text-6xl" : "text-2xl md:text-3xl",
          )}
        >
          {category.name}
        </h3>
        {detail ? (
          <p
            className={cn(
              "line-clamp-2 text-sm text-(--h-on-ink-muted)",
              lead ? "md:max-w-md md:text-base" : "",
            )}
          >
            {detail}
          </p>
        ) : null}
      </div>
      <span
        className="absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-(--h-accent) transition-transform duration-500 group-hover:scale-x-100 motion-reduce:transition-none"
        aria-hidden
      />
    </Link>
  );
}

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
  const headingCopy =
    copy.actionHref && !copy.actionLabel ? { ...copy, actionLabel: "See all" } : copy;

  return (
    <HomeSection
      tone="paper"
      labelledBy={copy.title ? "categories-heading" : undefined}
      label="Categories"
    >
      <HomeHeading id="categories-heading" copy={headingCopy} tone="paper" />
      <div
        data-reveal
        className={cn(
          "grid grid-cols-2 gap-3 md:grid-cols-12 md:gap-4",
          compact ? "auto-rows-[9rem] md:auto-rows-[10rem]" : "auto-rows-[11rem] md:auto-rows-[14rem]",
        )}
      >
        {categories.map((category, index) => (
          <CategoryTile
            key={category.categoryId}
            category={category}
            lead={index === 0}
            rowAction={rowAction}
          />
        ))}
      </div>
    </HomeSection>
  );
}
