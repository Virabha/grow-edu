import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { BlogPostView } from "@/features/blog/components/blog-post-view";
import { getBlogPost, getBlogPosts } from "@/lib/blog";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPost(slug);

  if (!post) return { title: "Article not found — grotutor" };

  const image = post.coverImageUrl ?? post.meta.ogImageUrl ?? undefined;

  return {
    title: post.meta.title,
    description: post.meta.description ?? undefined,
    alternates: post.meta.canonicalUrl
      ? { canonical: post.meta.canonicalUrl }
      : undefined,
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

  const relatedPool = await getBlogPosts({
    categorySlug: post.categories[0]?.slug,
    limit: 8,
  });
  const related = relatedPool.filter((item) => item.slug !== post.slug).slice(0, 4);

  return (
    <>
      {post.meta.structuredData ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(post.meta.structuredData),
          }}
        />
      ) : null}
      <BlogPostView post={post} related={related} />
    </>
  );
}
