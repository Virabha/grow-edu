"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { BookOpen } from "lucide-react";
import { useCategories } from "@/lib/hooks/use-categories";
import { SecureImage } from "@/components/ui/secure-image";
import {
  catalogContainerClass,
  catalogRailClass,
  pressClass,
} from "@/components/catalog/catalog-ui";
import { cn } from "@/lib/utils";
import { extraStr, idList, type SectionCopy } from "@/lib/home-copy";
import { CopyHeading, ViewAllButton } from "./section-heading";

export function CategoriesSection({ copy }: { copy: SectionCopy }) {
  const { data: categories = [], isLoading } = useCategories();
  const parents = categories.filter((c) => !c.parentCategoryId);
  const picked = idList(copy, "categoryIds");
  const parentCategories = picked.length
    ? picked
        .map((id) => parents.find((category) => category.categoryId === id))
        .filter((category): category is (typeof parents)[number] => Boolean(category))
    : parents;
  const compact = extraStr(copy, "cardStyle") === "compact";
  const seeAll = copy.actionHref;
  const rowAction = extraStr(copy, "rowAction");

  if (!isLoading && parentCategories.length === 0) return null;

  return (
    <section className="bg-background py-12 md:py-16" aria-labelledby={copy.title ? "categories-heading" : undefined}>
      <div className={catalogContainerClass}>
        <CopyHeading id="categories-heading" copy={copy} />

        {isLoading ? (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-64 animate-pulse rounded-md bg-muted" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
            {parentCategories.map((cat, i) => (
              <motion.div
                key={cat.categoryId}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.06 }}
              >
                <Link
                  href={`/batches?category=${cat.categoryId}`}
                  className={cn(
                    "group block h-full overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg",
                    catalogRailClass.batch,
                    pressClass,
                  )}
                >
                  <div
                    className={cn(
                      "relative flex items-center justify-center overflow-hidden bg-muted",
                      compact ? "h-28" : "h-44 sm:h-48",
                    )}
                  >
                    {cat.imageUrl ? (
                      <SecureImage
                        src={cat.imageUrl}
                        alt={cat.name}
                        className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                    ) : (
                      <BookOpen className="size-12 text-primary/40" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                  </div>
                  <div className="p-4 sm:p-5">
                    <h3 className="line-clamp-1 text-sm font-bold text-foreground group-hover:text-primary sm:text-base">
                      {cat.name}
                    </h3>
                    {cat.description ? (
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {cat.description}
                      </p>
                    ) : null}
                    {typeof cat.coursesCount === "number" ? (
                      <span className="mt-3 inline-flex rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
                        {cat.coursesCount} {cat.coursesCount === 1 ? "course" : "courses"}
                      </span>
                    ) : null}
                    {rowAction ? (
                      <span className="mt-2 block text-xs font-medium text-primary">{rowAction}</span>
                    ) : null}
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}

        {seeAll ? (
          <div className="mt-10 flex justify-center">
            <ViewAllButton href={seeAll}>{copy.actionLabel || "See all"}</ViewAllButton>
          </div>
        ) : null}
      </div>
    </section>
  );
}
