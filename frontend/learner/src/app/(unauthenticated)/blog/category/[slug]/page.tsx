import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MarketingHero } from "@/components/landing/marketing-hero";
import { getBlogCategories, getBlogPosts } from "@/lib/blog";
import { getPageChrome } from "@/lib/public-content";
import { BlogListing } from "@/features/blog/components/blog-listing";
import { BlogSearch } from "@/features/blog/components/blog-search";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const categories = await getBlogCategories();
  const category = categories.find((c) => c.slug === slug);

  if (!category) return { title: "Category — grotutor blog" };

  return {
    title: `${category.name} — grotutor blog`,
    description: `Articles filed under ${category.name}.`,
    alternates: { canonical: `/blog/category/${category.slug}` },
  };
}

export default async function BlogCategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ search?: string }>;
}) {
  const [{ slug }, { search }] = await Promise.all([params, searchParams]);
  const chrome = await getPageChrome();

  const categories = await getBlogCategories();
  const category = categories.find((c) => c.slug === slug);
  if (!category) notFound();

  const posts = await getBlogPosts({ categorySlug: slug, search });

  return (
    <main className="bg-background">
      <MarketingHero
        eyebrow={chrome.blogKicker || "Writing"}
        title={`${category.name} articles`}
        subtitle={`Everything we have published under ${category.name}.`}
        imageSrc="/images/landing/books.jpg"
        imagePosition="center"
        headingId="blog-category-hero-heading"
        search={
          <BlogSearch defaultValue={search} categorySlug={slug} compact />
        }
      />
      <BlogListing
        posts={posts}
        categories={categories}
        activeCategory={slug}
        search={search}
      />
    </main>
  );
}
