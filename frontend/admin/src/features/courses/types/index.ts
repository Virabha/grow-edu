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
  problemId: string | null;
  assignmentId: string | null;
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
  problemId?: string | null;
  assignmentId?: string;
  duration?: number;
  status?: LessonStatus;
}

export type UpdateLessonPayload = Partial<CreateLessonPayload>;

export interface ReorderLessonsPayload {
  lessons: Array<{ lessonId: string; order: number; subjectId?: string }>;
}

export interface ReorderSubjectsPayload {
  subjects: Array<{ subjectId: string; displayOrder: number }>;
}

export interface UnlockRule {
  unlockAt: string | null;
  unlockAfterDays: number | null;
}

export interface PendingEncodingJob {
  jobId: string;
  lessonId: string;
  renditionKind: "VIDEO" | "AUDIO";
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
  TEXT: "Text",
  QUIZ: "Quiz",
  DOCUMENT: "Document",
  AUDIO: "Audio",
  RICH: "Article",
  LIVE_SESSION: "Live session",
  CODING: "Coding exercise",
  ASSIGNMENT: "Assignment",
};

export const LESSON_TYPE_HINTS: Record<LessonType, string> = {
  VIDEO: "A recorded lesson learners watch",
  TEXT: "A short written note",
  QUIZ: "Questions that grade themselves",
  DOCUMENT: "A PDF or slide deck",
  AUDIO: "A recording learners listen to",
  RICH: "A formatted article with code, images and inline questions",
  LIVE_SESSION: "A scheduled class in the timetable",
  CODING: "A problem from the bank with test cases",
  ASSIGNMENT: "Work learners submit for marking",
};
