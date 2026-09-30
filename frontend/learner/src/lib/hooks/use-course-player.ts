"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { coursePlayerApi } from "@/lib/api/services/course-player";
import { playerApi, type PositionUpdate } from "@/lib/api/services/player";

const CONTENT_REFETCH_MS = 120_000;
const PROGRESS_REFETCH_MS = 30_000;
const NOTE_REFETCH_MS = 60_000;

function liveOpts(ms: number) {
  return {
    refetchInterval: ms,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true as const,
    refetchOnReconnect: true as const,
  };
}

export function useCourseContent(batchId: string | null, enabled = true) {
  return useQuery({
    queryKey: ["course-player", "content", batchId],
    queryFn: () => coursePlayerApi.getContent(batchId!),
    enabled: !!batchId && enabled,
    ...liveOpts(CONTENT_REFETCH_MS),
  });
}

export function useLessonProgress(batchId: string | null, enabled = true) {
  return useQuery({
    queryKey: ["course-player", "progress", batchId],
    queryFn: () => coursePlayerApi.getLessonProgress(batchId!),
    enabled: !!batchId && enabled,
    ...liveOpts(PROGRESS_REFETCH_MS),
  });
}

export function useCurrentLesson(
  batchId: string | null,
  lessonId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: ["course-player", "lesson", batchId, lessonId],
    queryFn: () => coursePlayerApi.getLesson(batchId!, lessonId!),
    enabled: !!batchId && !!lessonId && enabled,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    staleTime: 300_000,
  });
}

export function useResolvedFile(key: string | null | undefined, enabled = true) {
  return useQuery({
    queryKey: ["course-player", "file", key],
    queryFn: () => coursePlayerApi.resolveFile(key ?? ""),
    enabled: typeof key === "string" && key.trim() !== "" && enabled,
    staleTime: 240_000,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

export function usePlayerResources(batchId: string | null, enabled = true) {
  return useQuery({
    queryKey: ["course-player", "resources", batchId],
    queryFn: () => coursePlayerApi.listResources(batchId ?? ""),
    enabled: !!batchId && enabled,
    staleTime: 120_000,
    refetchOnWindowFocus: false,
  });
}

export function useAssignmentBrief(
  assignmentId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: ["course-player", "assignment-brief", assignmentId],
    queryFn: () => coursePlayerApi.getAssignmentBrief(assignmentId ?? ""),
    enabled: !!assignmentId && enabled,
    retry: false,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
}

export function useRichContent(
  batchId: string | null,
  lessonId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: ["course-player", "rich-content", batchId, lessonId],
    queryFn: () => coursePlayerApi.getRichContent(batchId!, lessonId!),
    enabled: !!batchId && !!lessonId && enabled,
    staleTime: 300_000,
    refetchOnWindowFocus: false,
  });
}

export function useLessonNote(
  batchId: string | null,
  lessonId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: ["course-player", "note", batchId, lessonId],
    queryFn: () => coursePlayerApi.getLessonNote(batchId!, lessonId!),
    enabled: !!batchId && !!lessonId && enabled,
    ...liveOpts(NOTE_REFETCH_MS),
  });
}

export function useUpsertLessonNote(batchId: string, lessonId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: string) =>
      coursePlayerApi.upsertLessonNote(batchId, lessonId, body),
    onSuccess: () =>
      qc.invalidateQueries({
        queryKey: ["course-player", "note", batchId, lessonId],
      }),
  });
}

export function useDeleteLessonNote(batchId: string, lessonId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => coursePlayerApi.deleteLessonNote(batchId, lessonId),
    onSuccess: () =>
      qc.invalidateQueries({
        queryKey: ["course-player", "note", batchId, lessonId],
      }),
  });
}

export function useRecordProgress(batchId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      lessonId,
      ...dto
    }: {
      lessonId: string;
      completed?: boolean;
      timeSpent?: number;
      lastPosition?: number;
      watchedSeconds?: number;
    }) => coursePlayerApi.recordProgress(batchId, lessonId, dto),
    onMutate: async ({ lessonId, completed }) => {
      if (!completed) return undefined;
      await qc.cancelQueries({ queryKey: ["course-player", "progress", batchId] });
      const prev = qc.getQueryData<import("@/lib/api/services/course-player").LessonProgressRow[]>(
        ["course-player", "progress", batchId],
      );
      const now = new Date().toISOString();
      qc.setQueryData<import("@/lib/api/services/course-player").LessonProgressRow[]>(
        ["course-player", "progress", batchId],
        (old) => {
          if (!old) return old;
          const existing = old.find((r) => r.lessonId === lessonId);
          if (existing) {
            return old.map((r) =>
              r.lessonId === lessonId ? { ...r, completed: true, completedAt: now } : r,
            );
          }
          return [
            ...old,
            {
              userId: "",
              lessonId,
              batchId,
              completed: true,
              completedAt: now,
              timeSpent: 0,
              lastPosition: null,
              positionRecordedAt: null,
              watchedSeconds: 0,
              listenedSeconds: 0,
              pagesViewed: 0,
              lastAccessed: now,
              updatedAt: now,
            },
          ];
        },
      );
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev !== undefined) {
        qc.setQueryData(["course-player", "progress", batchId], ctx.prev);
      }
    },
    onSuccess: () =>
      qc.invalidateQueries({
        queryKey: ["course-player", "progress", batchId],
      }),
  });
}

export function useInlineAnswers(
  batchId: string | null,
  lessonId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: ["course-player", "inline-answers", batchId, lessonId],
    queryFn: () => coursePlayerApi.getInlineAnswers(batchId!, lessonId!),
    enabled: !!batchId && !!lessonId && enabled,
    staleTime: 30_000,
  });
}

export function useAnswerInlineQuestion(batchId: string, lessonId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      questionId,
      response,
    }: {
      questionId: string;
      response: unknown;
    }) =>
      coursePlayerApi.answerInlineQuestion(
        batchId,
        lessonId,
        questionId,
        response,
      ),
    onSuccess: () =>
      qc.invalidateQueries({
        queryKey: ["course-player", "inline-answers", batchId, lessonId],
      }),
  });
}

export function useResumePosition(
  batchId: string | null,
  lessonId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: ["course-player", "position", batchId, lessonId],
    queryFn: () => playerApi.getPosition(batchId!, lessonId!),
    enabled: !!batchId && !!lessonId && enabled,
    staleTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

export function useRecordPositions(batchId: string) {
  return useMutation({
    mutationFn: (positions: PositionUpdate[]) =>
      playerApi.recordPositions(batchId, positions),
  });
}
