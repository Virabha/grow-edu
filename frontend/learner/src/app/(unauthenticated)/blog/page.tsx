import type { Metadata } from "next";

import { MarketingHero } from "@/components/landing/marketing-hero";
import { getBlogCategories, getBlogPosts } from "@/lib/blog";
import { getPageChrome } from "@/lib/public-content";
import { BlogListing } from "@/features/blog/components/blog-listing";
import { BlogSearch } from "@/features/blog/components/blog-search";

export async function generateMetadata(): Promise<Metadata> {
  const chrome = await getPageChrome();
  return {
    title: chrome.blogTitle
      ? `${chrome.blogTitle} — grotutor`
      : "Blog — grotutor",
    description:
      chrome.blogSubtitle ||
      "Study method, exam strategy, and what we are changing in the product.",
  };
}

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string }>;
}) {
  const { search } = await searchParams;
  const chrome = await getPageChrome();

  const [posts, categories] = await Promise.all([
    getBlogPosts({ search }),
    getBlogCategories(),
  ]);

  return (
    <main className="bg-background">
      <MarketingHero
        eyebrow={chrome.blogKicker || "Writing"}
        title={chrome.blogTitle || "The grotutor blog"}
        subtitle={
          chrome.blogSubtitle ||
          "Study method, exam strategy, and what we are changing in the product."
        }
        imageSrc="/images/landing/books.jpg"
        imagePosition="center"
        headingId="blog-hero-heading"
        search={<BlogSearch defaultValue={search} compact />}
      />
      <BlogListing posts={posts} categories={categories} search={search} />
    </main>
  );
}
