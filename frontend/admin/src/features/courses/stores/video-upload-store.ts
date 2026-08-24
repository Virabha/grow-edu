import { create } from "zustand";
import type { Upload } from "tus-js-client";

export type VideoUploadPhase =
  | "idle"
  | "uploading"
  | "encoding"
  | "done"
  | "failed";

export interface LessonUploadSlice {
  phase: VideoUploadPhase;
  progress: number;
  jobId: string | null;
  errorMessage: string | null;
}

export const DEFAULT_SLICE: LessonUploadSlice = {
  phase: "idle",
  progress: 0,
  jobId: null,
  errorMessage: null,
};

interface VideoUploadStore {
  uploads: Record<string, LessonUploadSlice>;
  setPhase: (
    lessonId: string,
    phase: VideoUploadPhase,
    errorMessage?: string,
  ) => void;
  setProgress: (lessonId: string, progress: number) => void;
  setJobId: (lessonId: string, jobId: string) => void;
  reset: (lessonId: string) => void;
}

export const useVideoUploadStore = create<VideoUploadStore>((set) => ({
  uploads: {},
  setPhase: (lessonId, phase, errorMessage) =>
    set((s) => ({
      uploads: {
        ...s.uploads,
        [lessonId]: {
          ...(s.uploads[lessonId] ?? DEFAULT_SLICE),
          phase,
          errorMessage: errorMessage ?? null,
        },
      },
    })),
  setProgress: (lessonId, progress) =>
    set((s) => ({
      uploads: {
        ...s.uploads,
        [lessonId]: {
          ...(s.uploads[lessonId] ?? DEFAULT_SLICE),
          progress,
        },
      },
    })),
  setJobId: (lessonId, jobId) =>
    set((s) => ({
      uploads: {
        ...s.uploads,
        [lessonId]: {
          ...(s.uploads[lessonId] ?? DEFAULT_SLICE),
          jobId,
        },
      },
    })),
  reset: (lessonId) =>
    set((s) => {
      const next = { ...s.uploads };
      delete next[lessonId];
      return { uploads: next };
    }),
}));

const uploadInstances = new Map<string, Upload>();

export function registerUpload(lessonId: string, upload: Upload): void {
  uploadInstances.set(lessonId, upload);
}

export function abortUpload(lessonId: string): void {
  const inst = uploadInstances.get(lessonId);
  if (inst) {
    void inst.abort();
    uploadInstances.delete(lessonId);
  }
}

export function clearUpload(lessonId: string): void {
  uploadInstances.delete(lessonId);
}
