import { apiClient } from '@/lib/api/client';
import type {
  Page,
  PaginatedPages,
  PaletteResponse,
  SectionTemplate,
  CreatePageDto,
  UpdatePageDto,
} from '../types';

export const pageBuilderApi = {
  listPages: (page = 1, limit = 50) =>
    apiClient
      .get<PaginatedPages>('/pages', { params: { page, limit } })
      .then((r) => r.data),

  getPage: (id: string) =>
    apiClient.get<Page>(`/pages/${id}`).then((r) => r.data),

  createPage: (dto: CreatePageDto) =>
    apiClient.post<Page>('/pages', dto).then((r) => r.data),

  updatePage: (id: string, dto: UpdatePageDto) =>
    apiClient.patch<Page>(`/pages/${id}`, dto).then((r) => r.data),

  publishPage: (id: string) =>
    apiClient.post<Page>(`/pages/${id}/publish`).then((r) => r.data),

  unpublishPage: (id: string) =>
    apiClient.post<Page>(`/pages/${id}/unpublish`).then((r) => r.data),

  deletePage: (id: string) =>
    apiClient
      .delete<{ deleted: boolean; id: string }>(`/pages/${id}`)
      .then((r) => r.data),

  getPalette: () =>
    apiClient.get<PaletteResponse>('/pages/palette').then((r) => r.data),

  getPaletteSections: () =>
    apiClient.get<SectionTemplate[]>('/page-sections').then((r) => r.data),
};
