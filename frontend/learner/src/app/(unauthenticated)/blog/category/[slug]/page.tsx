import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CatalogHero } from "@/components/catalog/catalog-hero";
import { getBlogCategories, getBlogPosts } from "@/lib/blog";
import { BlogListing } from "../../_components/blog-listing";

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

  const categories = await getBlogCategories();
  const category = categories.find((c) => c.slug === slug);
  if (!category) notFound();

  const posts = await getBlogPosts({ categorySlug: slug, search });

  return (
    <>
      <CatalogHero
        eyebrow="Writing"
        title={
          <>
            {category.name} <em className="text-primary">articles</em>
          </>
        }
        subtitle={`Everything we have published under ${category.name}.`}
      />
      <BlogListing
        posts={posts}
        categories={categories}
        activeCategory={slug}
        search={search}
      />
    </>
  );
}
