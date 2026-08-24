"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import {
  assignmentsApi,
  type CreateAssignmentDto,
  type UpdateAssignmentDto,
} from "../api/assignments.api";

export function useAssignments(enabled = true) {
  return useQuery({
    queryKey: queryKeys.assignments.list(),
    queryFn: () => assignmentsApi.list({ limit: 100 }),
    enabled,
  });
}

export function useAssignment(id: string | null) {
  return useQuery({
    queryKey: queryKeys.assignments.detail(id ?? undefined),
    queryFn: () => assignmentsApi.getById(id!),
    enabled: !!id,
  });
}

export function useCreateAssignment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateAssignmentDto) => assignmentsApi.create(dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.assignments.all() }),
  });
}

export function useUpdateAssignment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateAssignmentDto }) =>
      assignmentsApi.update(id, dto),
    onSuccess: (_, { id }) =>
      qc.invalidateQueries({ queryKey: queryKeys.assignments.detail(id) }),
  });
}
