import Link from "next/link";
import { Newspaper } from "lucide-react";

import { CatalogEmpty } from "@/components/catalog/catalog-empty";
import { CatalogToolbar } from "@/components/catalog/catalog-toolbar";
import { CatalogListingCard } from "@/components/catalog/catalog-listing-card";
import {
  catalogChipScrollerClass,
  catalogGridClass,
  catalogOverlayMetaClass,
  catalogPillActiveClass,
  catalogPillIdleClass,
} from "@/components/catalog/catalog-ui";
import { MarketingSection } from "@/components/landing/marketing-section";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { BlogCategory, BlogPostSummary } from "@/lib/blog";
import { BlogSearch } from "./blog-search";

function postMeta(post: BlogPostSummary) {
  return [
    post.authorName,
    post.publishedAt ? formatDate(post.publishedAt) : null,
    `${post.readMinutes} min read`,
  ]
    .filter(Boolean)
    .join(" · ");
}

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
    <>
      <CatalogToolbar
        leading={
          <div className={catalogChipScrollerClass}>
            <Link
              href={href()}
              className={!activeCategory ? catalogPillActiveClass : catalogPillIdleClass}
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
        }
        trailing={<BlogSearch defaultValue={search} categorySlug={activeCategory} />}
      />

      <MarketingSection
        eyebrow="Articles"
        title="Latest writing"
        description="Method notes, exam strategy, and product updates."
      >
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
          <ul className={cn(catalogGridClass, "[&>*]:min-w-0")}>
            {posts.map((post) => (
              <li key={post.id}>
                <CatalogListingCard
                  tone="neutral"
                  href={`/blog/${post.slug}`}
                  title={post.title}
                  thumbnail={post.coverImageUrl}
                  eyebrow={post.categoryName ?? undefined}
                  description={post.excerpt ?? undefined}
                  meta={
                    <p className={catalogOverlayMetaClass}>{postMeta(post)}</p>
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </MarketingSection>
    </>
  );
}
