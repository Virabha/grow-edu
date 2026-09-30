const DRAFT_PREFIX = "groedu.quiz-draft.";
const DRAFT_MAX_AGE_MS = 12 * 60 * 60 * 1000;

export interface QuizAnswerDraft {
  answers: Record<string, unknown>;
  savedAt: number;
}

function storage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function keyFor(attemptId: string): string {
  return `${DRAFT_PREFIX}${attemptId}`;
}

function isDraft(value: unknown): value is QuizAnswerDraft {
  if (typeof value !== "object" || value === null) return false;
  if (!("answers" in value) || !("savedAt" in value)) return false;
  const { answers, savedAt } = value;
  return (
    typeof savedAt === "number" &&
    Number.isFinite(savedAt) &&
    typeof answers === "object" &&
    answers !== null &&
    !Array.isArray(answers)
  );
}

export function readAnswerDraft(attemptId: string): QuizAnswerDraft | null {
  const store = storage();
  if (store === null) return null;
  try {
    const raw = store.getItem(keyFor(attemptId));
    if (raw === null) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isDraft(parsed)) return null;
    if (Date.now() - parsed.savedAt > DRAFT_MAX_AGE_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeAnswerDraft(
  attemptId: string,
  answers: Record<string, unknown>,
): void {
  const store = storage();
  if (store === null) return;
  const draft: QuizAnswerDraft = { answers, savedAt: Date.now() };
  try {
    store.setItem(keyFor(attemptId), JSON.stringify(draft));
  } catch {
    pruneAnswerDrafts();
  }
}

export function clearAnswerDraft(attemptId: string): void {
  const store = storage();
  if (store === null) return;
  try {
    store.removeItem(keyFor(attemptId));
  } catch {
    return;
  }
}

export function pruneAnswerDrafts(): void {
  const store = storage();
  if (store === null) return;
  try {
    const stale: string[] = [];
    for (let index = 0; index < store.length; index += 1) {
      const key = store.key(index);
      if (key === null || !key.startsWith(DRAFT_PREFIX)) continue;
      const raw = store.getItem(key);
      if (raw === null) continue;
      const parsed: unknown = JSON.parse(raw);
      if (!isDraft(parsed) || Date.now() - parsed.savedAt > DRAFT_MAX_AGE_MS) {
        stale.push(key);
      }
    }
    for (const key of stale) store.removeItem(key);
  } catch {
    return;
  }
}

export function resolveInitialAnswers(
  attemptId: string,
  serverAnswers: Record<string, unknown>,
  serverUpdatedAt: string | undefined,
): Record<string, unknown> {
  const draft = readAnswerDraft(attemptId);
  if (draft === null) return serverAnswers;
  const serverAt =
    serverUpdatedAt === undefined ? 0 : new Date(serverUpdatedAt).getTime();
  if (Number.isFinite(serverAt) && serverAt >= draft.savedAt) {
    return serverAnswers;
  }
  return draft.answers;
}

export function isAnswerGiven(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (typeof value === "number") return Number.isFinite(value);
  if (Array.isArray(value)) return value.some((entry) => isAnswerGiven(entry));
  return true;
}
