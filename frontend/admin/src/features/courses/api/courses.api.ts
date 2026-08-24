import { apiClient } from "@/lib/api/client";
import type {
  ApprovalQueueItem,
  CourseLesson,
  CourseSubject,
  CreateLessonPayload,
  LessonSubmission,
  PendingEncodingJob,
  ReorderLessonsPayload,
  ReorderSubjectsPayload,
  UnlockRule,
  UpdateLessonPayload,
  VideoEncodingJobStatus,
  VideoUploadCredential,
} from "../types";

export const coursesApi = {
  getFullCurriculum: (batchId: string) =>
    apiClient
      .get<CourseSubject[]>(`/batches/${batchId}/content`)
      .then((r) => r.data),

  createLesson: (batchId: string, dto: CreateLessonPayload) =>
    apiClient
      .post<CourseLesson>(`/batches/${batchId}/lessons`, dto)
      .then((r) => r.data),

  updateLesson: (
    batchId: string,
    lessonId: string,
    dto: UpdateLessonPayload,
  ) =>
    apiClient
      .patch<CourseLesson>(`/batches/${batchId}/lessons/${lessonId}`, dto)
      .then((r) => r.data),

  deleteLesson: (batchId: string, lessonId: string) =>
    apiClient
      .delete<{ success: boolean }>(`/batches/${batchId}/lessons/${lessonId}`)
      .then((r) => r.data),

  reorderLessons: (batchId: string, payload: ReorderLessonsPayload) =>
    apiClient
      .put<{ success: boolean }>(`/batches/${batchId}/lessons/reorder`, payload)
      .then((r) => r.data),

  reorderSubjects: (batchId: string, payload: ReorderSubjectsPayload) =>
    apiClient
      .put<{ success: boolean }>(`/batches/${batchId}/subjects/reorder`, payload)
      .then((r) => r.data),

  duplicateLesson: (batchId: string, lessonId: string) =>
    apiClient
      .post<CourseLesson>(`/batches/${batchId}/lessons/${lessonId}/duplicate`, {})
      .then((r) => r.data),

  getUnlockRule: (batchId: string, lessonId: string) =>
    apiClient
      .get<UnlockRule>(`/batches/${batchId}/lessons/${lessonId}/unlock-rule`)
      .then((r) => r.data),

  createVideoUpload: (body: {
    batchId: string;
    lessonId: string;
    title?: string;
  }) =>
    apiClient
      .post<VideoUploadCredential>("/video-encoding/create-upload", body)
      .then((r) => r.data),

  getVideoStatus: (jobId: string) =>
    apiClient
      .get<VideoEncodingJobStatus>(`/video-encoding/status/${jobId}`)
      .then((r) => r.data),

  getPendingJobs: (batchId: string) =>
    apiClient
      .get<PendingEncodingJob[]>(`/video-encoding/pending/${batchId}`)
      .then((r) => r.data),

  getMySubmissions: () =>
    apiClient
      .get<LessonSubmission[]>("/instructor/submissions")
      .then((r) => r.data),

  getApprovalQueue: () =>
    apiClient
      .get<ApprovalQueueItem[]>("/admin/approvals")
      .then((r) => r.data),

  approveLesson: (lessonId: string) =>
    apiClient
      .post<{ success: boolean }>(
        `/admin/approvals/lessons/${lessonId}/approve`,
        {},
      )
      .then((r) => r.data),

  rejectLesson: (lessonId: string, comment: string) =>
    apiClient
      .post<{ success: boolean }>(
        `/admin/approvals/lessons/${lessonId}/reject`,
        { comment },
      )
      .then((r) => r.data),

  submitLessonForApproval: (
    batchId: string,
    lessonId: string,
  ) =>
    apiClient
      .patch<CourseLesson>(`/batches/${batchId}/lessons/${lessonId}`, {
        status: "PENDING_APPROVAL",
      })
      .then((r) => r.data),
};
