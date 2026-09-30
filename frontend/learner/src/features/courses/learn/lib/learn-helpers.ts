import { getApiError } from "@/lib/api/errors";
import type { ContentLesson, ContentSubject, LessonProgressRow } from "@/lib/api/services/course-player";

export type PanelId = "notes" | "qa" | "resources";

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
  if (seconds == null || !Number.isFinite(seconds) || seconds <= 0) return "";
  const whole = Math.round(seconds);
  if (whole < 60) return "under a minute";
  const m = Math.floor(whole / 60);
  const s = whole % 60;
  if (s === 0) return `${String(m)}m`;
  return `${String(m)}m ${String(s).padStart(2, "0")}s`;
}

const VALIDATOR_SHAPE =
  /^[a-z][A-Za-z0-9]*(?:\.[A-Za-z0-9[\]]+)*\s+(?:must|should|has to|cannot|can not|is not|are not)\b/;

export function learnerMessage(err: unknown, fallback: string): string {
  const { message, messages, statusCode } = getApiError(err, fallback);
  const [first] = messages;
  if (first === undefined) return message;
  if (messages.length > 1) return fallback;
  if (statusCode === 400 && VALIDATOR_SHAPE.test(first)) return fallback;
  return message;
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
