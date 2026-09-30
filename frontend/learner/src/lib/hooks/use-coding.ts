"use client";

import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { codingApi } from "@/lib/api/services/coding";

export function useProblems(enabled = true) {
  return useQuery({
    queryKey: ["coding", "problems"],
    queryFn: codingApi.getProblems,
    staleTime: 60_000,
    enabled,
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

export function useDrafts(problemId: string, languages: string[]) {
  return useQueries({
    queries: languages.map((lang) => ({
      queryKey: ["coding", "draft", problemId, lang] as const,
      queryFn: () => codingApi.getDraft(problemId, lang),
      staleTime: 0,
      refetchOnWindowFocus: false,
      retry: false,
    })),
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

export function useSubmissions(problemId: string | null) {
  return useQuery({
    queryKey: ["coding", "submissions", problemId],
    queryFn: () => {
      if (problemId === null) {
        return Promise.reject(new Error("problemId required"));
      }
      return codingApi.getSubmissions(problemId);
    },
    enabled: problemId !== null,
  });
}

export function useRunPolling(runId: string | null) {
  return useQuery({
    queryKey: ["coding", "run", runId],
    queryFn: () => {
      if (runId === null) return Promise.reject(new Error("runId required"));
      return codingApi.getRun(runId);
    },
    enabled: runId !== null,
    refetchInterval: (query) => {
      const run = query.state.data;
      if (!run || run.status === "COMPLETE") return false;
      return 1000;
    },
  });
}

export function useRunCode(problemId: string) {
  return useMutation({
    mutationFn: ({
      language,
      sourceCode,
    }: {
      language: string;
      sourceCode: string;
    }) => codingApi.runSample(problemId, language, sourceCode),
  });
}

export function useJudgeSubmission(problemId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      language,
      sourceCode,
    }: {
      language: string;
      sourceCode: string;
    }) => codingApi.submitForJudging(problemId, language, sourceCode),
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: ["coding", "submissions", problemId],
      });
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
