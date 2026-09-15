import type { RichNode } from "@/lib/rich-document";

export interface BlogCategoryOption {
  id: string;
  name: string;
  slug: string;
}

export interface BlogPostDraft {
  id?: string;
  title: string;
  slug: string;
  slugTouched: boolean;
  excerpt: string;
  contentRich: RichNode[] | null;
  coverImageUrl: string;
  authorName: string;
  status: string;
  scheduledAt: string;
  categoryIds: string[];
  tagsText: string;
  metaTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  ogImageUrl: string;
}

export const EMPTY_DRAFT: BlogPostDraft = {
  title: "",
  slug: "",
  slugTouched: false,
  excerpt: "",
  contentRich: null,
  coverImageUrl: "",
  authorName: "",
  status: "DRAFT",
  scheduledAt: "",
  categoryIds: [],
  tagsText: "",
  metaTitle: "",
  metaDescription: "",
  canonicalUrl: "",
  ogImageUrl: "",
};
