"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { codingApi } from "@/lib/api/services/coding";

export function useProblems() {
  return useQuery({
    queryKey: ["coding", "problems"],
    queryFn: codingApi.getProblems,
    staleTime: 60_000,
  });
}

export function useProblem(problemId: string | null) {
  return useQuery({
    queryKey: ["coding", "problem", problemId],
    queryFn: () => {
      if (problemId === null) return Promise.reject(new Error("problemId required"));
      return codingApi.getProblem(problemId);
    },
    enabled: problemId !== null,
    staleTime: 300_000,
    refetchOnWindowFocus: false,
  });
}

export function useAssertions(problemId: string | null) {
  return useQuery({
    queryKey: ["coding", "assertions", problemId],
    queryFn: () => {
      if (problemId === null) return Promise.reject(new Error("problemId required"));
      return codingApi.getAssertions(problemId);
    },
    enabled: problemId !== null,
    staleTime: 300_000,
    refetchOnWindowFocus: false,
  });
}

export function useDraft(problemId: string | null, language: string | null) {
  return useQuery({
    queryKey: ["coding", "draft", problemId, language],
    queryFn: () => {
      if (problemId === null || language === null)
        return Promise.reject(new Error("required"));
      return codingApi.getDraft(problemId, language);
    },
    enabled: problemId !== null && language !== null,
    staleTime: 0,
    refetchOnWindowFocus: false,
    retry: false,
  });
}

export function usePastResults(problemId: string | null) {
  return useQuery({
    queryKey: ["coding", "results", problemId],
    queryFn: () => {
      if (problemId === null) return Promise.reject(new Error("problemId required"));
      return codingApi.getPastResults(problemId);
    },
    enabled: problemId !== null,
    staleTime: 30_000,
  });
}

export function useEditorial(problemId: string | null, enabled = false) {
  return useQuery({
    queryKey: ["coding", "editorial", problemId],
    queryFn: () => {
      if (problemId === null) return Promise.reject(new Error("problemId required"));
      return codingApi.getEditorial(problemId);
    },
    enabled: problemId !== null && enabled,
    staleTime: 300_000,
    refetchOnWindowFocus: false,
  });
}

export function useSaveDraft(problemId: string) {
  return useMutation({
    mutationFn: ({
      language,
      sourceCode,
    }: {
      language: string;
      sourceCode: string;
    }) => codingApi.saveDraft(problemId, language, sourceCode),
  });
}

export function useSubmitResult(problemId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (passedOrdinals: number[]) =>
      codingApi.submitResult(problemId, passedOrdinals),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["coding", "results", problemId] });
      void qc.invalidateQueries({ queryKey: ["coding", "problems"] });
    },
  });
}

export function useGiveUp(problemId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => codingApi.giveUp(problemId),
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: ["coding", "editorial", problemId],
      });
    },
  });
}
