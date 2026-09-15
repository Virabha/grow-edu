import type { RichNode } from "@/lib/rich-document";
import { getPublicJson } from "@/lib/public-http";

export const BLOG_TAG = "cms-blog";

export interface BlogCategory {
  id: string;
  name: string;
  slug: string;
}

export interface BlogPostSummary {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  coverImageUrl: string | null;
  authorName: string | null;
  tags: string[] | null;
  views: number;
  publishedAt: string | null;
  categoryId: string | null;
  categoryName: string | null;
  categories: BlogCategory[];
  readMinutes: number;
}

export interface BlogPostDetail extends Omit<BlogPostSummary, "categoryName"> {
  categoryName: string | null;
  content: string;
  contentRich: RichNode[] | null;
  meta: {
    title: string;
    description: string | null;
    canonicalUrl: string | null;
    ogImageUrl: string | null;
    structuredData: Record<string, unknown> | null;
  };
}

interface Paginated<T> {
  data: T[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export function getBlogCategories(): Promise<BlogCategory[]> {
  return getPublicJson<BlogCategory[]>("/blog/categories/public", []);
}

export async function getBlogPosts(options: {
  categorySlug?: string;
  search?: string;
  limit?: number;
} = {}): Promise<BlogPostSummary[]> {
  const params = new URLSearchParams();
  if (options.categorySlug) params.set("categorySlug", options.categorySlug);
  if (options.search) params.set("search", options.search);
  params.set("limit", String(options.limit ?? 24));

  const result = await getPublicJson<Paginated<BlogPostSummary>>(
    `/blog/posts/public?${params.toString()}`,
    { data: [], pagination: { page: 1, limit: 0, total: 0, totalPages: 0 } },
  );
  return result.data ?? [];
}

export function getBlogPost(slug: string): Promise<BlogPostDetail | null> {
  return getPublicJson<BlogPostDetail | null>(
    `/blog/posts/public/${encodeURIComponent(slug)}`,
    null,
  );
}
