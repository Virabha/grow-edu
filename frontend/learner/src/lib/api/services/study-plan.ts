import axios from "axios";
import { apiClient } from "../client";

export interface StudyPlanItem {
  kind: string;
  title: string;
  durationMinutes: number;
  rationale: string;
}

export interface StudyPlanInputs {
  goalKey: string | null;
  levelKey: string | null;
  availableMinutesPerDay: number;
  weakTopicCount: number;
  reviewItemsDue: number;
  upcomingTestCount: number;
  pulledForwardCount?: number;
}

export interface StudyPlan {
  planId: string;
  summary: string;
  items: StudyPlanItem[];
  inputs: StudyPlanInputs;
  generatedAt: string;
}

export interface LessonChapter {
  startSeconds: number;
  title: string;
}

export interface LectureSummary {
  summaryId: string;
  lessonId: string;
  status: string;
  summary: string | null;
  keyPoints: string[] | null;
  chapters: LessonChapter[] | null;
  requestedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ContinueLearningItem {
  batchId: string;
  batchTitle: string;
  batchSlug: string;
  lessonId: string;
  title: string;
  type: string;
  positionSeconds: number;
  completed: boolean;
  lastAccessedAt: string | null;
  resumed: boolean;
}

export const studyPlanApi = {
  getMine: (): Promise<StudyPlan | null> =>
    apiClient
      .get<StudyPlan>("/ai/study-plans/mine")
      .then((r) => r.data)
      .catch((err: unknown) => {
        if (axios.isAxiosError(err) && err.response?.status === 404) return null;
        throw err;
      }),

  getLectureSummary: (lessonId: string): Promise<LectureSummary | null> =>
    apiClient
      .get<LectureSummary>(`/ai/lessons/${lessonId}/summary`)
      .then((r) => r.data)
      .catch((err: unknown) => {
        if (axios.isAxiosError(err) && err.response?.status === 404) return null;
        throw err;
      }),

  getContinueLearning: (): Promise<ContinueLearningItem[]> =>
    apiClient
      .get<ContinueLearningItem[]>("/batches/continue-learning")
      .then((r) => r.data),
};
