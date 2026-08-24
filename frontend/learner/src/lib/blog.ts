import type { RichNode } from "@/lib/rich-document";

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

function apiBase(): string {
  return (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").replace(/\/$/, "");
}

async function fetchBlog<T>(path: string, fallback: T): Promise<T> {
  try {
    const res = await fetch(`${apiBase()}${path}`, {
      next: { tags: [BLOG_TAG], revalidate: 300 },
    });
    if (!res.ok) return fallback;
    return (await res.json()) as T;
  } catch {
    return fallback;
  }
}

export function getBlogCategories(): Promise<BlogCategory[]> {
  return fetchBlog<BlogCategory[]>("/blog/categories/public", []);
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

  const result = await fetchBlog<Paginated<BlogPostSummary>>(
    `/blog/posts/public?${params.toString()}`,
    { data: [], pagination: { page: 1, limit: 0, total: 0, totalPages: 0 } },
  );
  return result.data ?? [];
}

export async function getBlogPost(slug: string): Promise<BlogPostDetail | null> {
  try {
    const res = await fetch(`${apiBase()}/blog/posts/public/${encodeURIComponent(slug)}`, {
      next: { tags: [BLOG_TAG], revalidate: 300 },
    });
    if (!res.ok) return null;
    return (await res.json()) as BlogPostDetail;
  } catch {
    return null;
  }
}
