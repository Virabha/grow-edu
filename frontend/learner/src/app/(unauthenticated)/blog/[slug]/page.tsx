import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { CatalogHero } from "@/components/catalog/catalog-hero";
import { catalogDarkOutlineClass } from "@/components/catalog/catalog-ui";
import { Button } from "@/components/ui/button";
import { RichDocumentView } from "@/components/rich-document-view";
import { formatDate } from "@/lib/format";
import { getBlogPost } from "@/lib/blog";

const FALLBACK_COVER = "/images/landing/classroom-2.jpg";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPost(slug);

  if (!post) return { title: "Article not found — grotutor" };

  const image = post.meta.ogImageUrl ?? post.coverImageUrl ?? undefined;

  return {
    title: post.meta.title,
    description: post.meta.description ?? undefined,
    alternates: post.meta.canonicalUrl ? { canonical: post.meta.canonicalUrl } : undefined,
    openGraph: {
      type: "article",
      title: post.meta.title,
      description: post.meta.description ?? undefined,
      publishedTime: post.publishedAt ?? undefined,
      authors: post.authorName ? [post.authorName] : undefined,
      images: image ? [image] : undefined,
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getBlogPost(slug);

  if (!post) notFound();

  const meta = [
    post.authorName,
    post.publishedAt ? formatDate(post.publishedAt) : null,
    `${post.readMinutes} min read`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <main>
      {post.meta.structuredData && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(post.meta.structuredData),
          }}
        />
      )}

      <CatalogHero
        eyebrow={post.categoryName ?? "Writing"}
        title={post.title}
        subtitle={meta}
        image={post.coverImageUrl || FALLBACK_COVER}
        actions={
          <Button asChild size="lg" variant="outline" className={catalogDarkOutlineClass}>
            <Link href="/blog">
              <ArrowLeft className="size-4" />
              All articles
            </Link>
          </Button>
        }
      />

      <article className="py-12 md:py-14">
        <div className="container mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          {post.contentRich && post.contentRich.length > 0 ? (
            <RichDocumentView value={post.contentRich} />
          ) : (
            <div className="space-y-4">
              {post.content
                .split("\n\n")
                .filter(Boolean)
                .map((paragraph, index) => (
                  <p key={index} className="text-base leading-relaxed text-foreground/90">
                    {paragraph}
                  </p>
                ))}
            </div>
          )}

          {post.categories.length > 0 && (
            <nav aria-label="Categories" className="mt-10 flex flex-wrap items-center gap-2 border-t pt-6">
              <span className="text-sm text-muted-foreground">Filed under</span>
              {post.categories.map((category) => (
                <Link
                  key={category.id}
                  href={`/blog/category/${category.slug}`}
                  className="rounded-full border border-border px-3 py-1 text-xs font-medium transition-colors hover:border-primary hover:text-primary"
                >
                  {category.name}
                </Link>
              ))}
            </nav>
          )}

          {post.tags && post.tags.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-sm text-muted-foreground">Tags</span>
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </article>
    </main>
  );
}
