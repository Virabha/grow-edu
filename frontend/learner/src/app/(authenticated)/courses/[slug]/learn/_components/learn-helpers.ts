import type { ContentLesson, ContentSubject, LessonProgressRow } from "@/lib/api/services/course-player";

export type PanelId = "notes" | "qa" | "resources" | "summary";

export interface FlatLesson extends ContentLesson {
  subjectName: string;
}

export function flattenLessons(content: ContentSubject[] | undefined): FlatLesson[] {
  if (!content) return [];
  return content.flatMap((subject) =>
    subject.lessons.map((lesson) => ({
      ...lesson,
      subjectName: subject.name,
    })),
  );
}

export function formatLessonDuration(seconds: number | null | undefined): string {
  if (seconds == null || seconds <= 0) return "";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m === 0) return `${s}s`;
  if (s === 0) return `${m}m`;
  return `${m}m ${s}s`;
}

export function findResumeLessonId(
  flatLessons: FlatLesson[],
  progressMap: Map<string, LessonProgressRow>,
): string | null {
  let lastAccessed: { id: string; at: string } | null = null;
  let firstIncomplete: string | null = null;

  for (const lesson of flatLessons) {
    if (lesson.locked) continue;
    const prog = progressMap.get(lesson.lessonId);
    if (prog?.completed === true) continue;

    if (firstIncomplete === null) firstIncomplete = lesson.lessonId;

    if (prog?.lastAccessed) {
      if (lastAccessed === null || prog.lastAccessed > lastAccessed.at) {
        lastAccessed = { id: lesson.lessonId, at: prog.lastAccessed };
      }
    }
  }

  if (lastAccessed !== null) return lastAccessed.id;
  if (firstIncomplete !== null) return firstIncomplete;

  return flatLessons[0]?.lessonId ?? null;
}
