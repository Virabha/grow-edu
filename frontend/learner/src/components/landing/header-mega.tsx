"use client";

import Link from "next/link";
import Image from "next/image";
import { BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";

export type MegaCategory = {
  categoryId: string;
  name: string;
  imageUrl?: string | null;
  children?: Array<{
    categoryId: string;
    name: string;
    imageUrl?: string | null;
  }>;
};

export type MegaCourse = {
  batchId: string;
  slug: string;
  title: string;
  thumbnail?: string | null;
};

export function MegaPanel({
  mainCategories,
  activeCategoryId,
  activeCategory,
  hasChildren,
  menuCourses,
  onHoverCategory,
}: {
  mainCategories: MegaCategory[];
  activeCategoryId: string | null;
  activeCategory?: MegaCategory;
  hasChildren: boolean;
  menuCourses: MegaCourse[];
  onHoverCategory: (id: string) => void;
}) {
  return (
    <div className="w-[min(42rem,calc(100vw-1.5rem))] overflow-hidden rounded-lg border border-border bg-card shadow-lg">
      <div className="flex min-h-0 max-h-[min(24rem,70svh)]">
        <div className="w-44 shrink-0 overflow-y-auto border-r border-border bg-muted/40 p-2 sm:w-52">
          <p className="px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Categories
          </p>
          {mainCategories.map((cat) => (
            <Link
              key={cat.categoryId}
              href={`/courses?category=${cat.categoryId}`}
              onMouseEnter={() => onHoverCategory(cat.categoryId)}
              className={cn(
                "mb-0.5 flex items-center gap-2 rounded-md px-2 py-2 text-sm font-medium",
                activeCategoryId === cat.categoryId
                  ? "bg-primary text-primary-foreground"
                  : "text-foreground hover:bg-muted",
              )}
            >
              {cat.imageUrl ? (
                <Image
                  src={cat.imageUrl}
                  alt=""
                  width={28}
                  height={28}
                  className="size-7 shrink-0 rounded object-cover"
                />
              ) : (
                <BookOpen className="size-4 shrink-0 opacity-70" />
              )}
              <span className="truncate">{cat.name}</span>
            </Link>
          ))}
          <Link
            href="/batches"
            className="mt-1 block px-2 py-2 text-sm font-semibold text-primary hover:underline"
          >
            All batches
          </Link>
        </div>
        <div className="min-w-0 flex-1 overflow-y-auto p-3">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            {activeCategory?.name ?? "Batches"}
          </p>
          {hasChildren ? (
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {activeCategory!.children!.map((sub) => (
                <Link
                  key={sub.categoryId}
                  href={`/courses?category=${sub.categoryId}`}
                  className="flex items-center gap-2 rounded-md px-2 py-2 text-sm hover:bg-muted"
                >
                  {sub.imageUrl ? (
                    <Image
                      src={sub.imageUrl}
                      alt=""
                      width={28}
                      height={28}
                      className="size-7 shrink-0 rounded object-cover"
                    />
                  ) : (
                    <BookOpen className="size-4 shrink-0 text-muted-foreground" />
                  )}
                  <span className="truncate font-medium">{sub.name}</span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {menuCourses.length === 0 ? (
                <p className="col-span-full py-3 text-sm text-muted-foreground">
                  Loading batches…
                </p>
              ) : (
                menuCourses.map((course) => (
                  <Link
                    key={course.batchId}
                    href={`/batches/${course.slug}`}
                    className="flex items-center gap-2 rounded-md px-2 py-2 text-sm hover:bg-muted"
                  >
                    {course.thumbnail ? (
                      <Image
                        src={course.thumbnail}
                        alt=""
                        width={28}
                        height={28}
                        className="size-7 shrink-0 rounded object-cover"
                      />
                    ) : (
                      <BookOpen className="size-4 shrink-0 text-muted-foreground" />
                    )}
                    <span className="truncate font-medium">{course.title}</span>
                  </Link>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
