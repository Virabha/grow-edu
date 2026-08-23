export type PageStatus = 'DRAFT' | 'PUBLISHED';

export interface PageBlock {
  kind: string;
  displayOrder: number;
  visible: boolean;
  config: Record<string, unknown>;
}

export interface Page {
  id: string;
  slug: string;
  title: string;
  status: PageStatus;
  blocks: PageBlock[];
  metaTitle: string | null;
  metaDescription: string | null;
  canonicalUrl: string | null;
  ogImageUrl: string | null;
  structuredData: Record<string, unknown> | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PageListItem extends Page {
  sections: number;
}

export interface PaginatedPages {
  data: PageListItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface PaletteResponse {
  kinds: string[];
}

export interface SectionTemplate {
  id: string;
  name: string;
  group: string;
  description: string;
}

export interface CreatePageDto {
  title: string;
  slug?: string;
  metaTitle?: string;
  metaDescription?: string;
  canonicalUrl?: string;
  ogImageUrl?: string;
  structuredData?: Record<string, unknown>;
  blocks?: PageBlock[];
}

export interface UpdatePageDto {
  title?: string;
  slug?: string;
  metaTitle?: string | null;
  metaDescription?: string | null;
  canonicalUrl?: string | null;
  ogImageUrl?: string | null;
  structuredData?: Record<string, unknown> | null;
  blocks?: PageBlock[];
}
