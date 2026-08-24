import Link from "next/link";
import { Newspaper } from "lucide-react";

import { CatalogEmpty } from "@/components/catalog/catalog-empty";
import { CatalogToolbar } from "@/components/catalog/catalog-toolbar";
import { CatalogListingCard } from "@/components/catalog/catalog-listing-card";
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
  catalogSectionClass,
} from "@/components/catalog/catalog-ui";
import { Button } from "@/components/ui/button";
import { SecureImage } from "@/components/ui/secure-image";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { BlogCategory, BlogPostSummary } from "@/lib/blog";
import { BlogSearch } from "./blog-search";

const FALLBACK_COVER = "/images/landing/classroom-2.jpg";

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
  const [lead, ...rest] = posts;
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

      <section className={catalogSectionClass}>
        <div className={catalogContainerClass}>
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
                  <Button asChild variant="outline" size="sm" className="h-9 rounded-full">
                    <Link href="/blog">Clear filters</Link>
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
                      src={lead.coverImageUrl || FALLBACK_COVER}
                      alt=""
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className={cn(catalogCardBodyClass, "justify-center gap-2 sm:p-5")}>
                    {lead.categoryName && (
                      <span className={catalogEyebrowClass}>{lead.categoryName}</span>
                    )}
                    <h2 className={cn(catalogCardTitleClass, "text-xl sm:text-2xl")}>
                      {lead.title}
                    </h2>
                    {lead.excerpt && (
                      <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                        {lead.excerpt}
                      </p>
                    )}
                    <p className="text-sm text-muted-foreground">{postMeta(lead)}</p>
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
                        thumbnail={post.coverImageUrl || FALLBACK_COVER}
                        eyebrow={post.categoryName ?? undefined}
                        description={post.excerpt ?? undefined}
                        meta={
                          <p className={catalogOverlayMetaClass}>
                            {post.publishedAt ? formatDate(post.publishedAt) : ""} ·{" "}
                            {post.readMinutes} min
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
