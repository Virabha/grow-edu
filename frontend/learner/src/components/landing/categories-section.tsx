"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { useCategories } from "@/lib/hooks/use-categories";
import { SecureImage } from "@/components/ui/secure-image";
import type { Category } from "@/lib/api/services/categories";
import { catalogContainerClass } from "@/components/catalog/catalog-ui";
import { cn } from "@/lib/utils";
import { extraStr, idList, type SectionCopy } from "@/lib/home-copy";
import { landingSectionClass } from "./landing-section";
import { CopyHeading, ViewAllButton } from "./section-heading";

const covers = [
  "bg-[linear-gradient(135deg,#1e3a8a,#2563eb)]",
  "bg-[linear-gradient(135deg,#4c1d95,#7c3aed)]",
  "bg-[linear-gradient(135deg,#0f172a,#0e7490)]",
  "bg-[linear-gradient(135deg,#1d4ed8,#6366f1)]",
];

function coverClass(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) hash = (hash + id.charCodeAt(i)) % covers.length;
  return covers[hash] ?? covers[0];
}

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
    <section className={landingSectionClass} aria-labelledby={copy.title ? "categories-heading" : undefined}>
      <div className={catalogContainerClass}>
        <CopyHeading id="categories-heading" copy={copy} />

        {isLoading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className={cn("animate-pulse rounded-2xl bg-muted", compact ? "h-36" : "h-44")} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {parentCategories.map((cat, i) => (
              <motion.div
                key={cat.categoryId}
                className="h-full"
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: i * 0.05 }}
              >
                <CategoryTile cat={cat} compact={compact} rowAction={rowAction} />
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

function CategoryTile({
  cat,
  compact,
  rowAction,
}: {
  cat: Category;
  compact: boolean;
  rowAction: string;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(cat.imageUrl) && !imageFailed;

  return (
    <Link
      href={`/batches?category=${cat.categoryId}`}
      className={cn(
        "group relative flex w-full flex-col justify-end overflow-hidden rounded-2xl shadow-sm ring-1 ring-white/10 transition duration-300 hover:-translate-y-1 hover:shadow-xl motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        compact ? "h-36" : "h-44",
        coverClass(cat.categoryId),
      )}
    >
      {showImage && cat.imageUrl ? (
        <>
          <SecureImage
            src={cat.imageUrl}
            alt=""
            className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
            onError={() => setImageFailed(true)}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-black/20" />
        </>
      ) : (
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_0%,rgba(255,255,255,0.35),transparent_42%)]" />
      )}
      {typeof cat.coursesCount === "number" ? (
        <span className="absolute top-3 right-3 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-primary backdrop-blur-sm">
          {cat.coursesCount} {cat.coursesCount === 1 ? "course" : "courses"}
        </span>
      ) : null}
      <div className="relative m-2 rounded-xl border border-white/25 bg-black/35 px-2.5 py-2 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] backdrop-blur-md">
        <h3 className="line-clamp-1 text-[13px] font-semibold leading-4">{cat.name}</h3>
        <p className="mt-0.5 h-4 truncate text-[11px] text-white/80">
          {cat.description || rowAction}
        </p>
      </div>
    </Link>
  );
}
