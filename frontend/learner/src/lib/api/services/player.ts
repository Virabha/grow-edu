import axios from "axios";
import { apiClient } from "../client";

export interface LessonPosition {
  lessonId: string;
  positionSeconds: number;
  recordedAt: string | null;
  durationSeconds: number | null;
  completed: boolean;
}

export interface PositionUpdate {
  lessonId: string;
  positionSeconds: number;
  recordedAt: string;
  watchedSeconds?: number;
}

export const playerApi = {
  getPosition: (batchId: string, lessonId: string): Promise<LessonPosition | null> =>
    apiClient
      .get<LessonPosition>(`/batches/${batchId}/lessons/${lessonId}/position`)
      .then((r) => r.data)
      .catch((err: unknown) => {
        if (axios.isAxiosError(err) && err.response?.status === 404) return null;
        throw err;
      }),

  recordPositions: (batchId: string, positions: PositionUpdate[]) =>
    apiClient
      .put<{ applied: number; positions: LessonPosition[] }>(
        `/batches/${batchId}/positions`,
        { positions },
      )
      .then((r) => r.data),
};
