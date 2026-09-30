"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  batchesApi,
  type BatchDetail,
  type BatchResourceType,
  type BatchSessionType,
  type BatchesListParams,
  type CreateBatchDoubtInput,
  type CurriculumSubject,
  type ListBatchDoubtsParams,
  type QuizAnswerEntry,
} from "@/lib/api/services/batches";
import { queryKeys } from "@/lib/query-keys";
import { useAuthStore } from "@/lib/store/auth-store";

const LIVE_REFETCH_MS = 60_000;
const THREAD_REFETCH_MS = 20_000;
const FEED_REFETCH_MS = 45_000;
const SLOW_REFETCH_MS = 90_000;

function liveOpts(intervalMs: number) {
  return {
    refetchInterval: intervalMs,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true as const,
    refetchOnReconnect: true as const,
  };
}

export function useBatches(params?: BatchesListParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.batches.list(params),
    queryFn: () => batchesApi.list(params),
    enabled,
    ...liveOpts(SLOW_REFETCH_MS),
  });
}

export function useMyBatches(enabled = true) {
  return useQuery({
    queryKey: queryKeys.batches.mine(),
    queryFn: () => batchesApi.mine(),
    enabled,
    ...liveOpts(SLOW_REFETCH_MS),
  });
}

export function useBatchBySlug(slug: string | null, enabled = true) {
  const userId = useAuthStore((s) => s.user?.id ?? null);
  return useQuery({
    queryKey: [...queryKeys.batches.bySlug(slug ?? ""), userId ?? "guest"],
    queryFn: () => batchesApi.bySlug(slug!),
    enabled: !!slug && enabled,
    ...liveOpts(SLOW_REFETCH_MS),
  });
}

export function useBatchSessions(
  batchId: string | null,
  type?: BatchSessionType,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.batches.sessions(batchId ?? "", type),
    queryFn: () => batchesApi.listSessions(batchId!, type),
    enabled: !!batchId && enabled,
    ...liveOpts(LIVE_REFETCH_MS),
  });
}

export function useBatchSession(
  batchId: string | null,
  sessionId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.batches.session(batchId ?? "", sessionId ?? ""),
    queryFn: () => batchesApi.getSession(batchId!, sessionId!),
    enabled: !!batchId && !!sessionId && enabled,
    ...liveOpts(LIVE_REFETCH_MS),
  });
}

export function useBatchAnnouncements(batchId: string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.batches.announcements(batchId ?? ""),
    queryFn: () => batchesApi.listAnnouncements(batchId!),
    enabled: !!batchId && enabled,
    ...liveOpts(FEED_REFETCH_MS),
  });
}

export function useBatchResources(
  batchId: string | null,
  params?: { type?: BatchResourceType },
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.batches.resources(batchId ?? "", params),
    queryFn: () => batchesApi.listResources(batchId!, params),
    enabled: !!batchId && enabled,
    ...liveOpts(FEED_REFETCH_MS),
  });
}

export function useBatchDoubts(
  batchId: string | null,
  params?: ListBatchDoubtsParams,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.batches.doubts(batchId ?? "", params),
    queryFn: () => batchesApi.listDoubts(batchId!, params),
    enabled: !!batchId && enabled,
    ...liveOpts(FEED_REFETCH_MS),
  });
}

export function useBatchDoubt(batchId: string | null, doubtId: string | null) {
  return useQuery({
    queryKey: queryKeys.batches.doubt(batchId ?? "", doubtId ?? ""),
    queryFn: () => batchesApi.getDoubt(batchId!, doubtId!),
    enabled: !!batchId && !!doubtId,
    ...liveOpts(THREAD_REFETCH_MS),
  });
}

export function useCreateDoubt(batchId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateBatchDoubtInput) =>
      batchesApi.createDoubt(batchId, dto),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["batches", "doubts", batchId] }),
  });
}

export function useReplyToDoubt(batchId: string, doubtId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => batchesApi.replyToDoubt(batchId, doubtId, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.batches.doubt(batchId, doubtId) });
      qc.invalidateQueries({ queryKey: ["batches", "doubts", batchId] });
    },
  });
}

export function useBatchQuizzes(batchId: string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.batches.quizzes(batchId ?? ""),
    queryFn: () => batchesApi.listQuizzes(batchId!),
    enabled: !!batchId && enabled,
    ...liveOpts(SLOW_REFETCH_MS),
  });
}

export function useBatchQuiz(batchId: string | null, quizId: string | null) {
  return useQuery({
    queryKey: queryKeys.batches.quiz(batchId ?? "", quizId ?? ""),
    queryFn: () => batchesApi.getQuiz(batchId!, quizId!),
    enabled: !!batchId && !!quizId,
    // No interval; polling mid-attempt would clobber locally-tracked answers.
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });
}

export function useStartQuizAttempt(batchId: string, quizId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => batchesApi.startAttempt(batchId, quizId),
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: ["batches", "my-attempts", batchId, quizId],
      });
    },
  });
}

export function useSaveQuizAnswers(batchId: string, quizId: string) {
  return useMutation({
    mutationFn: ({
      attemptId,
      answers,
    }: {
      attemptId: string;
      answers: QuizAnswerEntry[];
    }) => batchesApi.saveAttemptAnswers(batchId, quizId, attemptId, answers),
  });
}

export function useSubmitQuizAttempt(batchId: string, quizId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      attemptId,
      answers,
    }: {
      attemptId: string;
      answers: Record<string, unknown>;
    }) => batchesApi.submitAttempt(batchId, quizId, attemptId, answers),
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: queryKeys.batches.quiz(batchId, quizId),
      });
      void qc.invalidateQueries({
        queryKey: ["batches", "my-attempts", batchId, quizId],
      });
    },
  });
}

export function useQuizLeaderboard(batchId: string | null, quizId: string | null) {
  return useQuery({
    queryKey: queryKeys.batches.leaderboard(batchId ?? "", quizId ?? ""),
    queryFn: () => batchesApi.leaderboard(batchId!, quizId!),
    enabled: !!batchId && !!quizId,
    ...liveOpts(SLOW_REFETCH_MS),
  });
}

export function useRecordAttendance(batchId: string) {
  return useMutation({
    mutationFn: ({
      sessionId,
      durationSeconds,
    }: {
      sessionId: string;
      durationSeconds?: number;
    }) => batchesApi.recordAttendance(batchId, sessionId, durationSeconds),
  });
}

export function useStartBatchCheckout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      batchId,
      couponCode,
    }: {
      batchId: string;
      couponCode?: string;
    }) => batchesApi.startCheckout(batchId, { couponCode }),
    onSuccess: (res, { batchId }) => {
      if (res.enrolled) {
        qc.setQueriesData<BatchDetail>(
          { queryKey: ["batches", "slug"] },
          (current) =>
            current && current.batchId === batchId
              ? {
                  ...current,
                  isEnrolled: true,
                  pendingPaymentId: null,
                  pendingPaymentStatus: null,
                }
              : current,
        );
      }
      void qc.invalidateQueries({ queryKey: ["batches"] });
    },
  });
}

export function useBatchDashboard(enabled = true) {
  return useQuery({
    queryKey: ["batches", "dashboard"],
    queryFn: () => batchesApi.dashboard(),
    enabled,
    ...liveOpts(SLOW_REFETCH_MS),
  });
}

export function useMyCertificate(batchId: string | null, enabled = true) {
  return useQuery({
    queryKey: ["batches", "my-certificate", batchId],
    queryFn: () => batchesApi.myCertificate(batchId!),
    enabled: !!batchId && enabled,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });
}

export function useMyBatchProgress(batchId: string | null, enabled = true) {
  return useQuery({
    queryKey: ["batches", "my-progress", batchId],
    queryFn: () => batchesApi.myProgress(batchId!),
    enabled: !!batchId && enabled,
    ...liveOpts(SLOW_REFETCH_MS),
  });
}

export function useBatchCurriculum(batchId: string | null, enabled = true) {
  const empty: CurriculumSubject[] = [];
  return useQuery({
    queryKey: ["batches", "curriculum", batchId] as const,
    queryFn: () =>
      batchId === null ? Promise.resolve(empty) : batchesApi.curriculum(batchId),
    enabled: !!batchId && enabled,
    ...liveOpts(SLOW_REFETCH_MS),
  });
}

export function useMyQuizAttempts(batchId: string | null, quizId: string | null) {
  return useQuery({
    queryKey: ["batches", "my-attempts", batchId, quizId] as const,
    queryFn: () => batchesApi.myAttempts(batchId!, quizId!),
    enabled: !!batchId && !!quizId,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });
}

export function useQuizAttemptSolutions(
  batchId: string | null,
  quizId: string | null,
  attemptId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: ["batches", "solutions", batchId, quizId, attemptId] as const,
    queryFn: () =>
      batchesApi.getAttemptSolutions(batchId!, quizId!, attemptId!),
    enabled: !!batchId && !!quizId && !!attemptId && enabled,
    refetchOnWindowFocus: false,
    retry: (count, error: unknown) => {
      const status = (error as { response?: { status?: number } })?.response?.status;
      if (status === 403 || status === 404 || status === 400) return false;
      return count < 2;
    },
  });
}
