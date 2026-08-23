"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Newspaper, Search, X } from "lucide-react";

import { CatalogHero } from "@/components/catalog/catalog-hero";
import { CatalogEmpty } from "@/components/catalog/catalog-empty";
import { CatalogToolbar } from "@/components/catalog/catalog-toolbar";
import {
  CatalogCardSkeleton,
  CatalogListingCard,
} from "@/components/catalog/catalog-listing-card";
import {
  catalogCardBodyClass,
  catalogCardClass,
  catalogCardTitleClass,
  catalogChipScrollerClass,
  catalogContainerClass,
  catalogEyebrowClass,
  catalogGoldEdgeClass,
  catalogGridClass,
  catalogMediaClass,
  catalogOverlayMetaClass,
  catalogPillActiveClass,
  catalogPillIdleClass,
  catalogSearchClass,
  catalogSearchInputClass,
  catalogSectionClass,
} from "@/components/catalog/catalog-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SecureImage } from "@/components/ui/secure-image";
import { Skeleton } from "@/components/ui/skeleton";
import { apiClient } from "@/lib/api/client";
import { useDebounce } from "@/hooks/use-debounce";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

interface Post {
  id: string;
  title: string;
  slug: string;
  categoryId: string;
  categoryName: string;
  excerpt: string;
  coverImage: string;
  authorName: string;
  readMinutes: number;
  publishedAt: string;
}

interface Category {
  id: string;
  name: string;
  slug: string;
}

export default function BlogPage() {
  const [search, setSearch] = React.useState("");
  const [categoryId, setCategoryId] = React.useState("all");
  const debounced = useDebounce(search, 300);

  const categories = useQuery({
    queryKey: ["blog", "categories"],
    queryFn: () =>
      apiClient.get<Category[]>("/blog/categories/public").then((r) => r.data),
  });

  const posts = useQuery({
    queryKey: ["blog", "posts", categoryId, debounced],
    queryFn: () =>
      apiClient
        .get<{ data: Post[] }>("/blog/posts/public", {
          params: { categoryId, search: debounced || undefined, limit: 24 },
        })
        .then((r) => r.data),
  });

  const rows = posts.data?.data ?? [];
  const [lead, ...rest] = rows;
  const hasFilters = !!debounced || categoryId !== "all";

  return (
    <>
      <CatalogHero
        eyebrow="Writing"
        title={
          <>
            The grotutor <em className="text-primary">blog</em>
          </>
        }
        subtitle="Study method, exam strategy, and what we are changing in the product."
      />

      <CatalogToolbar
        leading={
          <div className={catalogChipScrollerClass}>
            <button
              type="button"
              onClick={() => setCategoryId("all")}
              className={
                categoryId === "all"
                  ? catalogPillActiveClass
                  : catalogPillIdleClass
              }
            >
              All
            </button>
            {(categories.data ?? []).map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => setCategoryId(category.id)}
                className={
                  categoryId === category.id
                    ? catalogPillActiveClass
                    : catalogPillIdleClass
                }
              >
                {category.name}
              </button>
            ))}
          </div>
        }
        trailing={
          <form
            className={cn(catalogSearchClass, "w-full sm:w-44")}
            onSubmit={(e) => e.preventDefault()}
            role="search"
          >
            <Search className="size-3.5 shrink-0 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search articles…"
              aria-label="Search articles"
              className={catalogSearchInputClass}
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="grid size-5 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-3" />
              </button>
            ) : null}
          </form>
        }
      />

      <section className={catalogSectionClass}>
        <div className={catalogContainerClass}>
          {posts.isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-64 w-full rounded-xl sm:h-72" />
              <div className={catalogGridClass}>
                {Array.from({ length: 3 }).map((_, i) => (
                  <CatalogCardSkeleton key={i} />
                ))}
              </div>
            </div>
          ) : rows.length === 0 ? (
            <CatalogEmpty
              icon={<Newspaper className="size-5" />}
              title="Nothing here yet"
              description={
                hasFilters
                  ? "No articles match those filters."
                  : "The first article is on its way."
              }
              action={
                hasFilters ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-9 rounded-full"
                    onClick={() => {
                      setSearch("");
                      setCategoryId("all");
                    }}
                  >
                    Clear filters
                  </Button>
                ) : null
              }
            />
          ) : (
            <div className="space-y-4">
              {lead ? (
                <Link
                  href={`/blog/${lead.slug}`}
                  className={cn(catalogCardClass, "grid md:grid-cols-[1.1fr_1fr]")}
                >
                  <div className={catalogGoldEdgeClass} aria-hidden />
                  <div className={cn(catalogMediaClass, "md:aspect-auto md:min-h-[280px]")}>
                    <SecureImage
                      src={lead.coverImage}
                      alt=""
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className={cn(catalogCardBodyClass, "justify-center gap-2 sm:p-5")}>
                    <span className={catalogEyebrowClass}>{lead.categoryName}</span>
                    <h2 className={cn(catalogCardTitleClass, "text-xl sm:text-2xl")}>
                      {lead.title}
                    </h2>
                    <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                      {lead.excerpt}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {lead.authorName} · {formatDate(lead.publishedAt)} ·{" "}
                      {lead.readMinutes} min read
                    </p>
                  </div>
                </Link>
              ) : null}

              {rest.length > 0 ? (
                <ul className={cn(catalogGridClass, "[&>*]:min-w-0")}>
                  {rest.map((post) => (
                    <li key={post.id}>
                      <CatalogListingCard
                        href={`/blog/${post.slug}`}
                        title={post.title}
                        thumbnail={post.coverImage}
                        eyebrow={post.categoryName}
                        description={post.excerpt}
                        meta={
                          <p className={catalogOverlayMetaClass}>
                            {formatDate(post.publishedAt)} · {post.readMinutes}{" "}
                            min
                          </p>
                        }
                      />
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
