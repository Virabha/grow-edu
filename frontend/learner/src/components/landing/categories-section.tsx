"use client";

import Link from "next/link";
import { useCategories } from "@/lib/hooks/use-categories";
import { letterMark } from "@/components/catalog/letter-mark";
import { SecureImage } from "@/components/ui/secure-image";
import {
  catalogActionClass,
  catalogContainerClass,
  catalogGridClass,
  catalogRailClass,
  catalogRowClass,
  catalogThumbClass,
  letterTileClass,
  pressClass,
} from "@/components/catalog/catalog-ui";
import { cn } from "@/lib/utils";
import { SectionHeading, TextLink } from "./section-heading";

export function CategoriesSection() {
  const { data: categories = [], isLoading } = useCategories();
  const parentCategories = categories.filter((c) => !c.parentCategoryId);

  return (
    <section className="bg-background py-5" aria-labelledby="categories-heading">
      <div className={catalogContainerClass}>
        <SectionHeading
          id="categories-heading"
          kicker="Index"
          title="Tracks"
          action={<TextLink href="/batches">All batches</TextLink>}
        />

        {isLoading ? (
          <div className={catalogGridClass}>
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-14 animate-pulse rounded-md bg-muted"
              />
            ))}
          </div>
        ) : (
          <div className={catalogGridClass}>
            {parentCategories.map((cat) => (
              <Link
                key={cat.categoryId}
                href={`/batches?category=${cat.categoryId}`}
                className={cn(
                  catalogRowClass,
                  catalogRailClass.batch,
                  pressClass,
                )}
              >
                {cat.imageUrl ? (
                  <div className={catalogThumbClass}>
                    <SecureImage
                      src={cat.imageUrl}
                      alt=""
                      className="size-full object-cover"
                    />
                  </div>
                ) : (
                  <span className={letterTileClass}>{letterMark(cat.name)}</span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">
                    {cat.name}
                  </p>
                  {typeof cat.coursesCount === "number" ? (
                    <p className="font-mono text-[11px] text-muted-foreground">
                      {cat.coursesCount}{" "}
                      {cat.coursesCount === 1 ? "listing" : "listings"}
                    </p>
                  ) : (
                    <p className="font-mono text-[11px] text-muted-foreground">
                      Track
                    </p>
                  )}
                </div>
                <span className={catalogActionClass}>Open</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
