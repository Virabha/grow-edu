import Link from "next/link";

import {
  catalogContainerClass,
  catalogPillIdleClass,
  catalogSectionClass,
} from "@/components/catalog/catalog-ui";
import { CourseCover } from "@/components/home/course-cover";
import { MarketingSection } from "@/components/landing/marketing-section";
import { BackLink } from "@/components/layout/back-link";
import { RichDocumentView } from "@/components/rich-document-view";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { BlogPostDetail, BlogPostSummary } from "@/lib/blog";
import { BlogPostCard } from "@/features/blog/components/blog-post-card";

function authorInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

export function BlogPostView({
  post,
  related,
}: {
  post: BlogPostDetail;
  related: BlogPostSummary[];
}) {
  const category = post.categories[0];

  return (
    <main className="bg-background">
      <header>
        <div className={cn(catalogContainerClass, "py-5 md:py-7")}>
          <nav
            aria-label="Breadcrumb"
            className="text-xs text-muted-foreground"
          >
            <ol className="flex flex-wrap items-center gap-1.5">
              <li>
                <Link href="/blog" className="hover:text-foreground">
                  Blog
                </Link>
              </li>
              {category ? (
                <>
                  <li aria-hidden>/</li>
                  <li>
                    <Link
                      href={`/blog/category/${category.slug}`}
                      className="hover:text-foreground"
                    >
                      {category.name.trim()}
                    </Link>
                  </li>
                </>
              ) : null}
            </ol>
          </nav>

          <p className="mt-4 text-xs font-semibold text-primary">
            {(category?.name ?? "Writing").trim()}
          </p>
          <h1 className="mt-1.5 h-display h-poster max-w-4xl text-[clamp(2.25rem,5vw,4.25rem)] text-foreground">
            {post.title}
          </h1>
          {post.excerpt ? (
            <p className="mt-2 max-w-2xl text-base leading-relaxed text-foreground/80 md:text-lg">
              {post.excerpt}
            </p>
          ) : null}

          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            {post.authorName ? (
              <span className="flex items-center gap-1.5 rounded-full bg-(--h-tint) px-3 py-1 font-semibold text-foreground">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[9px] font-semibold text-primary">
                  {authorInitials(post.authorName)}
                </span>
                {post.authorName}
              </span>
            ) : null}
            {post.publishedAt ? (
              <span className="rounded-full bg-(--h-tint) px-3 py-1 font-semibold text-foreground">
                {formatDate(post.publishedAt)}
              </span>
            ) : null}
            <span className="rounded-full bg-(--h-tint) px-3 py-1 font-semibold text-foreground">
              {post.readMinutes} min
            </span>
          </div>

          <CourseCover
            title={post.title}
            image={post.coverImageUrl}
            sizes="(min-width: 1280px) 80rem, 100vw"
            className="mt-5 aspect-[2/1] w-full rounded-[22px] md:aspect-[3/1]"
          />
        </div>
      </header>

      <article className={catalogSectionClass}>
        <div className={cn(catalogContainerClass, "max-w-3xl")}>
          {post.contentRich && post.contentRich.length > 0 ? (
            <RichDocumentView
              value={post.contentRich}
              className="text-[0.975rem] leading-7 text-foreground [&_h1]:font-display [&_h2]:font-display [&_h3]:font-display [&_p]:text-foreground/90"
            />
          ) : (
            <div className="space-y-4">
              {post.content
                .split("\n\n")
                .filter(Boolean)
                .map((paragraph, index) => (
                  <p
                    key={index}
                    className="text-[0.975rem] leading-7 text-foreground/90"
                  >
                    {paragraph}
                  </p>
                ))}
            </div>
          )}

          {(post.categories.length > 0 || (post.tags && post.tags.length > 0)) && (
            <div className="mt-6 space-y-3 border-t border-border pt-5">
              {post.categories.length > 0 ? (
                <nav aria-label="Categories" className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-muted-foreground">
                    Filed under
                  </span>
                  {post.categories.map((item) => (
                    <Link
                      key={item.id}
                      href={`/blog/category/${item.slug}`}
                      className={catalogPillIdleClass}
                    >
                      {item.name.trim()}
                    </Link>
                  ))}
                </nav>
              ) : null}
              {post.tags && post.tags.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-muted-foreground">
                    Tags
                  </span>
                  {post.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex h-9 items-center rounded-md bg-muted px-2.5 text-xs text-muted-foreground"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          )}

          <div className="mt-6">
            <BackLink href="/blog">All articles</BackLink>
          </div>
        </div>
      </article>

      {related.length > 0 ? (
        <MarketingSection
          eyebrow="Keep reading"
          title="More from the blog"
          description="Other pieces in the same vein."
        >
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 [&>*]:min-w-0">
            {related.map((item) => (
              <li key={item.id}>
                <BlogPostCard post={item} />
              </li>
            ))}
          </ul>
        </MarketingSection>
      ) : null}
    </main>
  );
}
