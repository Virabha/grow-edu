import Link from "next/link";

import {
  catalogContainerClass,
  catalogMediaFrameClass,
  catalogPillIdleClass,
  catalogSectionClass,
} from "@/components/catalog/catalog-ui";
import { MarketingSection } from "@/components/landing/marketing-section";
import { BackLink } from "@/components/layout/back-link";
import { RichDocumentView } from "@/components/rich-document-view";
import { SecureImage } from "@/components/ui/secure-image";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { BlogPostDetail, BlogPostSummary } from "@/lib/blog";
import { BlogPostCard } from "@/features/blog/components/blog-post-card";

const COVER_FALLBACK = "/images/landing/books.jpg";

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
  const cover = post.coverImageUrl || COVER_FALLBACK;

  return (
    <main className="bg-background">
      <header className="relative overflow-hidden border-b border-border">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_88%_12%,rgba(29,78,216,0.16),transparent_34%),radial-gradient(circle_at_8%_92%,rgba(168,85,247,0.12),transparent_32%)]"
        />
        <div className={cn(catalogContainerClass, "relative z-[1] py-6 sm:py-8")}>
          <nav
            aria-label="Breadcrumb"
            className="font-mono text-[11px] text-muted-foreground"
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

          <p className="mt-4 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-primary">
            {(category?.name ?? "Writing").trim()}
          </p>
          <h1 className="mt-1.5 max-w-3xl font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl lg:text-[2.15rem] lg:leading-[1.1]">
            {post.title}
          </h1>
          {post.excerpt ? (
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-foreground/80 sm:text-[0.9375rem]">
              {post.excerpt}
            </p>
          ) : null}

          <div className="mt-4 flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-foreground">
            {post.authorName ? (
              <span className="flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1 uppercase tracking-wide text-foreground">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[9px] font-semibold text-primary">
                  {authorInitials(post.authorName)}
                </span>
                {post.authorName}
              </span>
            ) : null}
            {post.publishedAt ? (
              <span className="rounded-md border border-border bg-card px-2.5 py-1 uppercase tracking-wide text-foreground">
                {formatDate(post.publishedAt)}
              </span>
            ) : null}
            <span className="rounded-md border border-border bg-card px-2.5 py-1 uppercase tracking-wide text-foreground">
              {post.readMinutes} min
            </span>
          </div>

          <div className={cn(catalogMediaFrameClass, "mt-6 shadow-md")}>
            <SecureImage
              src={cover}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
            />
          </div>
        </div>
      </header>

      <article className={cn(catalogSectionClass, "border-b border-border")}>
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
            <div className="mt-8 space-y-3 border-t border-border pt-5">
              {post.categories.length > 0 ? (
                <nav aria-label="Categories" className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-wide text-muted-foreground">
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
                  <span className="font-mono text-[11px] uppercase tracking-wide text-muted-foreground">
                    Tags
                  </span>
                  {post.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex h-9 items-center rounded-md bg-muted px-2.5 font-mono text-[11px] text-muted-foreground"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          )}

          <div className="mt-8">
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
