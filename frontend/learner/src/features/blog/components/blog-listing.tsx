import Link from "next/link";
import { Newspaper } from "lucide-react";

import { CatalogEmpty } from "@/components/catalog/catalog-empty";
import {
  catalogChipScrollerClass,
  catalogPillActiveClass,
  catalogPillIdleClass,
  catalogToolbarRowClass,
} from "@/components/catalog/catalog-ui";
import { MarketingSection } from "@/components/landing/marketing-section";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { BlogCategory, BlogPostSummary } from "@/lib/blog";
import { BlogPostCard } from "@/features/blog/components/blog-post-card";
import { BlogSearch } from "@/features/blog/components/blog-search";

export function BlogListing({
  posts,
  categories,
  activeCategory,
  search,
}: {
  posts: BlogPostSummary[];
  categories: BlogCategory[];
  activeCategory?: string;
  search?: string;
}) {
  const hasFilters = !!search || !!activeCategory;

  function href(categorySlug?: string) {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    const query = params.toString();
    const base = categorySlug ? `/blog/category/${categorySlug}` : "/blog";
    return query ? `${base}?${query}` : base;
  }

  return (
    <MarketingSection>
      <div className={catalogToolbarRowClass}>
        <BlogSearch defaultValue={search} categorySlug={activeCategory} />
        {categories.length > 0 ? (
          <div className={cn(catalogChipScrollerClass, "flex-1")}>
            <Link
              href={href()}
              className={
                !activeCategory ? catalogPillActiveClass : catalogPillIdleClass
              }
            >
              All
            </Link>
            {categories.map((category) => (
              <Link
                key={category.id}
                href={href(category.slug)}
                className={
                  activeCategory === category.slug
                    ? catalogPillActiveClass
                    : catalogPillIdleClass
                }
              >
                {category.name}
              </Link>
            ))}
          </div>
        ) : null}
      </div>

      {posts.length === 0 ? (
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
              <Button asChild variant="outline" size="sm" className="h-9 rounded-md">
                <Link href="/blog">Clear filters</Link>
              </Button>
            ) : null
          }
        />
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 [&>*]:min-w-0">
          {posts.map((post) => (
            <li key={post.id}>
              <BlogPostCard post={post} />
            </li>
          ))}
        </ul>
      )}
    </MarketingSection>
  );
}
