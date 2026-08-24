"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getApiError } from "@/lib/api/errors";
import { coursesApi } from "../api/courses.api";
import { readinessKeys } from "./use-course-readiness";
import type {
  ApprovalQueueItem,
  CourseLesson,
  CourseSubject,
  CreateLessonPayload,
  LessonSubmission,
  ReorderLessonsPayload,
  ReorderSubjectsPayload,
  UnlockRule,
  UpdateLessonPayload,
} from "../types";


export const courseKeys = {
  curriculum: (batchId: string) => ["courses", "curriculum", batchId] as const,
  submissions: () => ["courses", "submissions"] as const,
  approvalQueue: () => ["courses", "approvalQueue"] as const,
  videoStatus: (jobId: string) => ["courses", "videoStatus", jobId] as const,
  pendingJobs: (batchId: string) => ["courses", "pendingJobs", batchId] as const,
  unlockRule: (batchId: string, lessonId: string) =>
    ["courses", "unlockRule", batchId, lessonId] as const,
};

const keys = courseKeys;

function invalidateCurriculumAndReadiness(
  qc: ReturnType<typeof useQueryClient>,
  batchId: string,
) {
  qc.invalidateQueries({ queryKey: keys.curriculum(batchId) });
  qc.invalidateQueries({ queryKey: readinessKeys.detail(batchId) });
}

export function useCurriculum(batchId: string | null) {
  return useQuery({
    queryKey: keys.curriculum(batchId ?? ""),
    queryFn: () => coursesApi.getFullCurriculum(batchId!),
    enabled: !!batchId,
  });
}

export function useCreateLesson(batchId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateLessonPayload) =>
      coursesApi.createLesson(batchId, dto),
    onSuccess: () => {
      invalidateCurriculumAndReadiness(qc, batchId);
      toast.success("Lesson added");
    },
    onError: (err: unknown) =>
      toast.error(getApiError(err, "Failed to add lesson").message),
  });
}

export function useUpdateLesson(batchId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      lessonId,
      dto,
    }: {
      lessonId: string;
      dto: UpdateLessonPayload;
    }) => coursesApi.updateLesson(batchId, lessonId, dto),
    onSuccess: () => {
      invalidateCurriculumAndReadiness(qc, batchId);
    },
    onError: (err: unknown) =>
      toast.error(getApiError(err, "Failed to update lesson").message),
  });
}

export function useDeleteLesson(batchId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (lessonId: string) =>
      coursesApi.deleteLesson(batchId, lessonId),
    onSuccess: () => {
      invalidateCurriculumAndReadiness(qc, batchId);
      toast.success("Lesson removed");
    },
    onError: (err: unknown) =>
      toast.error(getApiError(err, "Failed to remove lesson").message),
  });
}

export function useReorderLessons(batchId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: ReorderLessonsPayload) =>
      coursesApi.reorderLessons(batchId, payload),
    onMutate: async (payload) => {
      await qc.cancelQueries({ queryKey: keys.curriculum(batchId) });
      const previous = qc.getQueryData<CourseSubject[]>(keys.curriculum(batchId));
      if (previous) {
        const updates = new Map(payload.lessons.map((l) => [l.lessonId, l]));
        const newSections: CourseSubject[] = previous.map((section) => ({
          ...section,
          lessons: [] as CourseLesson[],
        }));
        const sectionMap = new Map(newSections.map((s) => [s.subjectId, s]));
        for (const section of previous) {
          for (const lesson of section.lessons) {
            const update = updates.get(lesson.lessonId);
            const targetSectionId = update?.subjectId ?? lesson.subjectId;
            const targetSection = sectionMap.get(targetSectionId);
            if (targetSection) {
              targetSection.lessons.push({
                ...lesson,
                order: update?.order ?? lesson.order,
                subjectId: targetSectionId,
              });
            }
          }
        }
        for (const section of newSections) {
          section.lessons.sort((a, b) => a.order - b.order);
        }
        qc.setQueryData(keys.curriculum(batchId), newSections);
      }
      return { previous };
    },
    onError: (
      err: unknown,
      _vars: ReorderLessonsPayload,
      context: { previous?: CourseSubject[] } | undefined,
    ) => {
      if (context?.previous) {
        qc.setQueryData(keys.curriculum(batchId), context.previous);
      }
      toast.error(getApiError(err, "Failed to reorder lessons").message);
    },
    onSuccess: () => {
      invalidateCurriculumAndReadiness(qc, batchId);
    },
  });
}

export function useReorderSubjects(batchId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: ReorderSubjectsPayload) =>
      coursesApi.reorderSubjects(batchId, payload),
    onMutate: async (payload) => {
      await qc.cancelQueries({ queryKey: keys.curriculum(batchId) });
      const previous = qc.getQueryData<CourseSubject[]>(keys.curriculum(batchId));
      if (previous) {
        const orderMap = new Map(
          payload.subjects.map((s) => [s.subjectId, s.displayOrder]),
        );
        const reordered = [...previous].sort(
          (a, b) =>
            (orderMap.get(a.subjectId) ?? a.displayOrder) -
            (orderMap.get(b.subjectId) ?? b.displayOrder),
        );
        qc.setQueryData(keys.curriculum(batchId), reordered);
      }
      return { previous };
    },
    onError: (
      err: unknown,
      _vars: ReorderSubjectsPayload,
      context: { previous?: CourseSubject[] } | undefined,
    ) => {
      if (context?.previous) {
        qc.setQueryData(keys.curriculum(batchId), context.previous);
      }
      toast.error(getApiError(err, "Failed to reorder sections").message);
    },
    onSuccess: () => {
      invalidateCurriculumAndReadiness(qc, batchId);
    },
  });
}

export function useDuplicateLesson(batchId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (lessonId: string) => coursesApi.duplicateLesson(batchId, lessonId),
    onSuccess: () => {
      invalidateCurriculumAndReadiness(qc, batchId);
      toast.success("Lesson duplicated");
    },
    onError: (err: unknown) =>
      toast.error(getApiError(err, "Failed to duplicate lesson").message),
  });
}

export function useUnlockRule(batchId: string, lessonId: string) {
  return useQuery<UnlockRule>({
    queryKey: keys.unlockRule(batchId, lessonId),
    queryFn: () => coursesApi.getUnlockRule(batchId, lessonId),
    enabled: !!batchId && !!lessonId,
  });
}

export function useVideoStatus(jobId: string | null, enabled = true) {
  return useQuery({
    queryKey: keys.videoStatus(jobId ?? ""),
    queryFn: () => coursesApi.getVideoStatus(jobId!),
    enabled: !!jobId && enabled,
    refetchInterval: (data) => {
      const status = data?.status;
      if (status === "COMPLETED" || status === "FAILED") return false;
      return 4000;
    },
  });
}

export function useMySubmissions() {
  return useQuery<LessonSubmission[]>({
    queryKey: keys.submissions(),
    queryFn: () => coursesApi.getMySubmissions(),
  });
}

export function useApprovalQueue() {
  return useQuery<ApprovalQueueItem[]>({
    queryKey: keys.approvalQueue(),
    queryFn: () => coursesApi.getApprovalQueue(),
  });
}

export function useApproveLesson() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (lessonId: string) => coursesApi.approveLesson(lessonId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.approvalQueue() });
      toast.success("Lesson approved");
    },
    onError: (err: unknown) =>
      toast.error(getApiError(err, "Failed to approve").message),
  });
}

export function useRejectLesson() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ lessonId, comment }: { lessonId: string; comment: string }) =>
      coursesApi.rejectLesson(lessonId, comment),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.approvalQueue() });
      toast.success("Lesson rejected");
    },
    onError: (err: unknown) =>
      toast.error(getApiError(err, "Failed to reject").message),
  });
}

export function useSubmitLessonForApproval(batchId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (lessonId: string) =>
      coursesApi.submitLessonForApproval(batchId, lessonId),
    onSuccess: () => {
      invalidateCurriculumAndReadiness(qc, batchId);
      qc.invalidateQueries({ queryKey: keys.submissions() });
      toast.success("Submitted for approval");
    },
    onError: (err: unknown) =>
      toast.error(getApiError(err, "Failed to submit for approval").message),
  });
}

export function usePendingEncodingJobs(batchId: string) {
  return useQuery({
    queryKey: keys.pendingJobs(batchId),
    queryFn: () => coursesApi.getPendingJobs(batchId),
    enabled: !!batchId,
    staleTime: 30_000,
  });
}
