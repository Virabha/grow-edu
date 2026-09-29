"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import { getApiError } from "@/lib/api/errors";
import { codingApi } from "../api/coding.api";
import type {
  CreateProblemDto,
  UpdateProblemDto,
  UpsertLanguageDto,
  UpsertCaseDto,
  UpsertAssertionDto,
  UpsertEditorialDto,
} from "../types";

const keys = {
  all: () => ["coding"] as const,
  problems: () => [...keys.all(), "problems"] as const,
  problem: (id: string) => [...keys.all(), "problem", id] as const,
  languages: () => [...keys.all(), "languages"] as const,
  executionStatus: () => [...keys.all(), "execution-status"] as const,
};

export function useExecutionStatus() {
  return useQuery({
    queryKey: keys.executionStatus(),
    queryFn: () => codingApi.getExecutionStatus(),
    staleTime: 30_000,
    retry: false,
  });
}

export function useProblems() {
  return useQuery({
    queryKey: keys.problems(),
    queryFn: () => codingApi.listProblems(),
  });
}

export function useCodingLanguages() {
  return useQuery({
    queryKey: keys.languages(),
    queryFn: () => codingApi.getLanguages(),
  });
}

export function useProblem(problemId: string | null) {
  return useQuery({
    queryKey: keys.problem(problemId ?? ""),
    queryFn: () => codingApi.getProblem(problemId!),
    enabled: !!problemId,
  });
}

export function useCreateProblem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateProblemDto) => codingApi.createProblem(dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.problems() });
    },
    onError: (err: unknown) =>
      toast.error(getApiError(err, "Failed to create problem").message),
  });
}

export function useUpdateProblem(problemId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpdateProblemDto) => codingApi.updateProblem(problemId, dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.problem(problemId) });
      toast.success("Problem saved");
    },
    onError: (err: unknown) =>
      toast.error(getApiError(err, "Failed to save problem").message),
  });
}

export function useUpsertLanguage(problemId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpsertLanguageDto) => codingApi.upsertLanguage(problemId, dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.problem(problemId) });
      toast.success("Language saved");
    },
    onError: (err: unknown) =>
      toast.error(getApiError(err, "Failed to save language").message),
  });
}

export function useUpsertCase(problemId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpsertCaseDto) => codingApi.upsertCase(problemId, dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.problem(problemId) });
      toast.success("Test case saved");
    },
    onError: (err: unknown) =>
      toast.error(getApiError(err, "Failed to save test case").message),
  });
}

export function useUpsertAssertion(problemId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpsertAssertionDto) => codingApi.upsertAssertion(problemId, dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.problem(problemId) });
      toast.success("Assertion saved");
    },
    onError: (err: unknown) =>
      toast.error(getApiError(err, "Failed to save assertion").message),
  });
}

export function useUpsertEditorial(problemId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpsertEditorialDto) => codingApi.upsertEditorial(problemId, dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.problem(problemId) });
      toast.success("Editorial saved");
    },
    onError: (err: unknown) =>
      toast.error(getApiError(err, "Failed to save editorial").message),
  });
}

export function usePublishProblem(problemId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => codingApi.publishProblem(problemId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.problem(problemId) });
      qc.invalidateQueries({ queryKey: keys.problems() });
      toast.success("Problem published");
    },
    onError: (err: unknown) =>
      toast.error(getApiError(err, "Failed to publish problem").message),
  });
}
