import type { ContentLesson, ContentSubject, LessonProgressRow } from "@/lib/api/services/course-player";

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
