import axios from "axios";
import type { RichNode } from "@/lib/rich-document";
import { apiClient } from "../client";

export type LessonType =
  | "VIDEO"
  | "TEXT"
  | "QUIZ"
  | "DOCUMENT"
  | "AUDIO"
  | "RICH"
  | "LIVE_SESSION"
  | "CODING"
  | "ASSIGNMENT";

export interface CurriculumItem {
  kind: "LESSON" | "TEST";
  placementId: string;
  order: number;
  title: string;
  type: string;
  lessonId: string | null;
  testId: string | null;
  sessionId: string | null;
  scheduledStartAt: string | null;
  locked: boolean;
  unlocksAt: string | null;
}

export interface CourseSubjectWithItems {
  subjectId: string;
  name: string;
  items: CurriculumItem[];
}

export interface ContentLesson {
  lessonId: string;
  subjectId: string;
  title: string;
  type: LessonType;
  duration: number | null;
  audioDuration: number | null;
  status: string;
  isFreePreview: boolean;
  locked: boolean;
  unlocksAt: string | null;
  quizId: string | null;
  sessionId: string | null;
  documentFileKey: string | null;
  documentPageCount: number | null;
  textContent: string | null;
  videoUrl: string | null;
  audioUrl: string | null;
  description: string | null;
  order: number;
}

export interface ContentSubject {
  subjectId: string;
  name: string;
  color: string | null;
  displayOrder: number;
  lessons: ContentLesson[];
}

export interface LessonDetail extends Omit<ContentLesson, "order"> {
  playbackUrl: string | null;
  problemId: string | null;
  assignmentId: string | null;
  session?: {
    sessionId: string;
    title: string;
    joinUrl: string | null;
    scheduledStartAt: string | null;
    scheduledEndAt: string | null;
    status: string;
    playbackUrl: string | null;
  } | null;
}

export interface LessonProgressRow {
  userId: string;
  lessonId: string;
  batchId: string;
  completed: boolean;
  completedAt: string | null;
  timeSpent: number;
  lastPosition: number | null;
  positionRecordedAt: string | null;
  watchedSeconds: number;
  listenedSeconds: number;
  pagesViewed: number;
  lastAccessed: string;
  updatedAt: string;
}

export interface RichBlock {
  type: string;
  [key: string]: unknown;
}

export interface InlineQuestionOption {
  id: string;
  content: unknown;
}

export interface InlineQuestion {
  questionId: string;
  type: string;
  prompt: unknown;
  options: InlineQuestionOption[];
}

export interface InlineAnswer {
  questionId: string;
  outcome: "CORRECT" | "PARTIAL" | "WRONG" | "SKIPPED";
  response: unknown;
}

export interface RichLessonContent {
  richContentId?: string;
  lessonId: string;
  blocks: RichBlock[];
  blocksRich?: RichNode[] | null;
  inlineQuestionIds?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export type AssignmentSubmissionType = "TEXT" | "FILE" | "LINK";

export interface AssignmentBrief {
  assignmentId: string;
  batchId: string;
  title: string;
  instructions: string | null;
  submissionType: AssignmentSubmissionType;
  maxMarks: number;
  passMarks: number;
  dueAt: string | null;
  allowResubmission: boolean;
  latestSubmission: {
    submissionId: string;
    attemptNo: number;
    status: string;
    marks: number | null;
    feedback: string | null;
    submittedAt: string | null;
  } | null;
}

export type FileAvailability = "available" | "missing" | "unknown";

export interface ResolvedFile {
  url: string | null;
  fileMissing: boolean;
  fileAvailability: FileAvailability;
}

export interface PlayerResource {
  resourceId: string;
  batchId: string;
  subjectId: string | null;
  title: string;
  description: string | null;
  type: string;
  fileKey: string;
  fileSize: number | null;
  pageCount: number | null;
  lessonId: string | null;
  attachedToLessonId: string | null;
  isDownloadable: boolean;
  fileUrl: string | null;
  viewUrl: string | null;
  downloadUrl: string | null;
  fileMissing: boolean;
  fileAvailability: FileAvailability;
}

export interface LessonNote {
  noteId: string;
  userId: string;
  lessonId: string;
  batchId: string;
  body: string;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export const coursePlayerApi = {
  getContent: (batchId: string) =>
    apiClient
      .get<ContentSubject[]>(`/batches/${batchId}/content`)
      .then((r) => r.data),

  getLesson: (batchId: string, lessonId: string) =>
    apiClient
      .get<LessonDetail>(`/batches/${batchId}/lessons/${lessonId}`)
      .then((r) => r.data),

  getLessonProgress: (batchId: string) =>
    apiClient
      .get<LessonProgressRow[]>(`/batches/${batchId}/progress`)
      .then((r) => r.data),

  recordProgress: (
    batchId: string,
    lessonId: string,
    dto: {
      completed?: boolean;
      timeSpent?: number;
      lastPosition?: number;
      watchedSeconds?: number;
    },
  ) =>
    apiClient
      .put<LessonProgressRow>(
        `/batches/${batchId}/lessons/${lessonId}/progress`,
        dto,
      )
      .then((r) => r.data),

  getRichContent: (batchId: string, lessonId: string) =>
    apiClient
      .get<RichLessonContent>(
        `/batches/${batchId}/lessons/${lessonId}/rich-content`,
      )
      .then((r) => r.data),

  getInlineAnswers: (batchId: string, lessonId: string) =>
    apiClient
      .get<InlineAnswer[]>(
        `/batches/${batchId}/lessons/${lessonId}/inline-questions`,
      )
      .then((r) => r.data),

  answerInlineQuestion: (
    batchId: string,
    lessonId: string,
    questionId: string,
    response: unknown,
  ) =>
    apiClient
      .post<{ questionId: string; outcome: InlineAnswer["outcome"] }>(
        `/batches/${batchId}/lessons/${lessonId}/inline-questions/${questionId}`,
        { response },
      )
      .then((r) => r.data),

  getLessonNote: (batchId: string, lessonId: string) =>
    apiClient
      .get<LessonNote | null>(`/batches/${batchId}/lessons/${lessonId}/note`)
      .then((r) => r.data)
      .catch((err: unknown) => {
        if (axios.isAxiosError(err) && err.response?.status === 404) return null;
        throw err;
      }),

  upsertLessonNote: (batchId: string, lessonId: string, body: string) =>
    apiClient
      .put<LessonNote>(`/batches/${batchId}/lessons/${lessonId}/note`, { body })
      .then((r) => r.data),

  deleteLessonNote: (batchId: string, lessonId: string) =>
    apiClient
      .delete(`/batches/${batchId}/lessons/${lessonId}/note`)
      .then((r) => r.data),

  resolveFile: (key: string) =>
    apiClient
      .get<ResolvedFile>("/files/storage/resolve", { params: { key } })
      .then((r) => r.data),

  listResources: (batchId: string) =>
    apiClient
      .get<PlayerResource[]>(`/batches/${batchId}/resources`)
      .then((r) => r.data),

  getAssignmentBrief: (assignmentId: string) =>
    apiClient
      .get<AssignmentBrief>(`/assignments/${assignmentId}/brief`)
      .then((r) => r.data),

  submitAssignment: (
    assignmentId: string,
    dto: {
      submissionType: AssignmentSubmissionType;
      fileKey?: string;
      textAnswer?: string;
      linkUrl?: string;
    },
  ) =>
    apiClient
      .post(`/assignments/${assignmentId}/submissions`, dto)
      .then((r) => r.data),

  uploadAssignmentFile: (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return apiClient
      .post<{ url: string; key: string }>("/files/storage/upload-url", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },
};
