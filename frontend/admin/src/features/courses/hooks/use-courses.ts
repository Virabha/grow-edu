"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getApiError } from "@/lib/api/errors";
import { coursesApi } from "../api/courses.api";
import type {
  ApprovalQueueItem,
  CreateLessonPayload,
  LessonSubmission,
  ReorderLessonsPayload,
  UpdateLessonPayload,
} from "../types";


export const courseKeys = {
  curriculum: (batchId: string) => ["courses", "curriculum", batchId] as const,
  submissions: () => ["courses", "submissions"] as const,
  approvalQueue: () => ["courses", "approvalQueue"] as const,
  videoStatus: (jobId: string) => ["courses", "videoStatus", jobId] as const,
  pendingJobs: (batchId: string) => ["courses", "pendingJobs", batchId] as const,
};

const keys = courseKeys;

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
      qc.invalidateQueries({ queryKey: keys.curriculum(batchId) });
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
      qc.invalidateQueries({ queryKey: keys.curriculum(batchId) });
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
      qc.invalidateQueries({ queryKey: keys.curriculum(batchId) });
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
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.curriculum(batchId) });
    },
    onError: (err: unknown) =>
      toast.error(getApiError(err, "Failed to reorder lessons").message),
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
      qc.invalidateQueries({ queryKey: keys.curriculum(batchId) });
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
