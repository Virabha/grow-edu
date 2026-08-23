'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { pageBuilderApi } from '../api/page-builder.api';
import type { CreatePageDto, UpdatePageDto } from '../types';

const PAGES_KEY = ['pages'] as const;
const PAGE_KEY = (id: string) => ['pages', 'detail', id] as const;
const PALETTE_SECTIONS_KEY = ['page-sections'] as const;

function useInvalidatePages() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: PAGES_KEY });
}

export function usePages() {
  return useQuery({
    queryKey: PAGES_KEY,
    queryFn: () => pageBuilderApi.listPages(),
  });
}

export function usePage(id: string | null) {
  return useQuery({
    queryKey: id !== null ? PAGE_KEY(id) : PAGES_KEY,
    queryFn: () => {
      if (id === null) throw new Error('id required');
      return pageBuilderApi.getPage(id);
    },
    enabled: id !== null,
  });
}

export function useCreatePage() {
  const invalidate = useInvalidatePages();
  return useMutation({
    mutationFn: (dto: CreatePageDto) => pageBuilderApi.createPage(dto),
    onSuccess: invalidate,
  });
}

export function useUpdatePage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdatePageDto }) =>
      pageBuilderApi.updatePage(id, dto),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: PAGES_KEY });
      qc.invalidateQueries({ queryKey: PAGE_KEY(id) });
    },
  });
}

export function usePublishPage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => pageBuilderApi.publishPage(id),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: PAGES_KEY });
      qc.invalidateQueries({ queryKey: PAGE_KEY(id) });
    },
  });
}

export function useUnpublishPage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => pageBuilderApi.unpublishPage(id),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: PAGES_KEY });
      qc.invalidateQueries({ queryKey: PAGE_KEY(id) });
    },
  });
}

export function useDeletePage() {
  const invalidate = useInvalidatePages();
  return useMutation({
    mutationFn: (id: string) => pageBuilderApi.deletePage(id),
    onSuccess: invalidate,
  });
}

export function usePaletteSections() {
  return useQuery({
    queryKey: PALETTE_SECTIONS_KEY,
    queryFn: pageBuilderApi.getPaletteSections,
    staleTime: Infinity,
  });
}
