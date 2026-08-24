import type { Metadata } from "next";

import { CatalogHero } from "@/components/catalog/catalog-hero";
import { getBlogCategories, getBlogPosts } from "@/lib/blog";
import { BlogListing } from "./_components/blog-listing";

export const metadata: Metadata = {
  title: "Blog — grotutor",
  description:
    "Study method, exam strategy, and what we are changing in the product.",
};

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string }>;
}) {
  const { search } = await searchParams;

  const [posts, categories] = await Promise.all([
    getBlogPosts({ search }),
    getBlogCategories(),
  ]);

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
      <BlogListing posts={posts} categories={categories} search={search} />
    </>
  );
}
