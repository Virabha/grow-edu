export type LessonType =
  | "VIDEO"
  | "TEXT"
  | "QUIZ"
  | "DOCUMENT"
  | "AUDIO"
  | "RICH"
  | "LIVE_SESSION";

export type LessonStatus =
  | "DRAFT"
  | "PENDING_APPROVAL"
  | "PROCESSING"
  | "SCHEDULED"
  | "READY";

export type VideoEncodingStatus =
  | "PENDING"
  | "PROCESSING"
  | "COMPLETED"
  | "FAILED";

export interface CourseLesson {
  lessonId: string;
  subjectId: string;
  title: string;
  type: LessonType;
  status: LessonStatus;
  order: number;
  description: string | null;
  isFreePreview: boolean;
  videoUrl: string | null;
  textContent: string | null;
  audioUrl: string | null;
  documentFileKey: string | null;
  quizId: string | null;
  sessionId: string | null;
  duration: number | null;
}

export interface CourseSubject {
  subjectId: string;
  batchId: string;
  name: string;
  color: string | null;
  displayOrder: number;
  lessons: CourseLesson[];
}

export interface CurriculumSection {
  subjectId: string;
  name: string;
  color: string | null;
  displayOrder: number;
  lessons: CourseLesson[];
}

export interface VideoUploadCredential {
  videoId: string;
  tusUploadUrl: string;
  tusAuth: {
    AuthorizationSignature: string;
    AuthorizationExpire: number;
    VideoId: string;
    LibraryId: string;
  };
}

export interface VideoEncodingJobStatus {
  jobId: string;
  status: VideoEncodingStatus;
  progress: number | null;
  errorMessage: string | null;
  lessonId: string;
  batchId: string;
}

export interface LessonSubmission {
  itemId: string;
  title: string;
  status: LessonStatus;
  batchId: string;
  batchTitle: string;
  subjectId: string;
  comment: string | null;
  reviewedAt: string | null;
}

export interface ApprovalQueueItem {
  kind: "LESSON";
  itemId: string;
  title: string;
  batchId: string;
  batchTitle: string;
  subjectId: string;
  subjectName: string;
  submittedBy: string | null;
  submittedByName: string | null;
  submittedAt: string | null;
  previousComment: string | null;
}

export interface CreateLessonPayload {
  subjectId: string;
  title: string;
  type: LessonType;
  order: number;
  description?: string;
  isFreePreview?: boolean;
  videoUrl?: string;
  textContent?: string;
  audioUrl?: string;
  documentFileKey?: string;
  quizId?: string;
  sessionId?: string;
  duration?: number;
  status?: LessonStatus;
}

export type UpdateLessonPayload = Partial<CreateLessonPayload>;

export interface ReorderLessonsPayload {
  lessons: Array<{ lessonId: string; order: number }>;
}

export type CourseLevel =
  | "BEGINNER"
  | "INTERMEDIATE"
  | "ADVANCED"
  | "ALL_LEVELS";

export const COURSE_LEVELS: { value: CourseLevel; label: string }[] = [
  { value: "BEGINNER", label: "Beginner" },
  { value: "INTERMEDIATE", label: "Intermediate" },
  { value: "ADVANCED", label: "Advanced" },
  { value: "ALL_LEVELS", label: "All levels" },
];

export const LESSON_TYPE_LABELS: Record<LessonType, string> = {
  VIDEO: "Video",
  TEXT: "Text / Article",
  QUIZ: "Quiz",
  DOCUMENT: "Document / PDF",
  AUDIO: "Audio",
  RICH: "Rich content",
  LIVE_SESSION: "Live session",
};
