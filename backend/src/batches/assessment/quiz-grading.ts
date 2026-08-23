import { BadRequestException } from "@nestjs/common";

import type {
  QuizCorrectAnswer,
  QuizFillBlankKey,
  QuizShortAnswerKey,
} from "../../database/schema";

export type QuizQuestionType =
  | "MCQ_SINGLE"
  | "MCQ_MULTI"
  | "NUMERICAL"
  | "TRUE_FALSE"
  | "SHORT_ANSWER"
  | "FILL_BLANK";

export interface GradableQuestion {
  type: QuizQuestionType;
  correctAnswer: QuizCorrectAnswer;
  allowPartialCredit?: boolean;
  options?: Array<{ id: string; text: string }> | null;
}

const MAX_PATTERN_LENGTH = 200;

export function fractionEarned(
  question: GradableQuestion,
  given: unknown,
): number {
  switch (question.type) {
    case "MCQ_SINGLE":
      return given === question.correctAnswer ? 1 : 0;

    case "MCQ_MULTI":
      return multiAnswerFraction(question, given);

    case "TRUE_FALSE":
      return normaliseBoolean(given) === question.correctAnswer ? 1 : 0;

    case "NUMERICAL": {
      const expected = question.correctAnswer as {
        value: number;
        tolerance?: number;
      };
      const numeric = Number(given);
      if (Number.isNaN(numeric)) return 0;
      return Math.abs(numeric - expected.value) <= (expected.tolerance ?? 0)
        ? 1
        : 0;
    }

    case "SHORT_ANSWER": {
      const key = question.correctAnswer as QuizShortAnswerKey;
      if (typeof given !== "string") return 0;
      return matchesShortAnswer(key, given) ? 1 : 0;
    }

    case "FILL_BLANK": {
      const key = question.correctAnswer as QuizFillBlankKey;
      if (!Array.isArray(given) || key.gaps.length === 0) return 0;
      const correct = key.gaps.filter((gap, index) => {
        const answer = given[index];
        return typeof answer === "string" && acceptedBy(gap.accepted, answer);
      }).length;
      return correct / key.gaps.length;
    }
  }
}

function multiAnswerFraction(
  question: GradableQuestion,
  given: unknown,
): number {
  if (!Array.isArray(given) || !Array.isArray(question.correctAnswer)) return 0;

  const correct = new Set(question.correctAnswer as string[]);
  const chosen = new Set(given.filter((v): v is string => typeof v === "string"));

  const hits = [...chosen].filter((v) => correct.has(v)).length;
  const misses = chosen.size - hits;

  if (!question.allowPartialCredit) {
    return hits === correct.size && misses === 0 ? 1 : 0;
  }

  if (misses > 0) return 0;
  return correct.size === 0 ? 0 : hits / correct.size;
}

function normalise(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

function normaliseBoolean(given: unknown): boolean | null {
  if (typeof given === "boolean") return given;
  if (given === "true") return true;
  if (given === "false") return false;
  return null;
}

function acceptedBy(accepted: string[], given: string): boolean {
  const candidate = normalise(given);
  return accepted.some((entry) => normalise(entry) === candidate);
}

function matchesShortAnswer(key: QuizShortAnswerKey, given: string): boolean {
  if (acceptedBy(key.accepted ?? [], given)) return true;
  if (typeof key.pattern !== "string" || key.pattern.length === 0) return false;
  return matchesWildcard(normalise(key.pattern), normalise(given));
}

export function matchesWildcard(pattern: string, value: string): boolean {
  let patternIndex = 0;
  let valueIndex = 0;
  let starIndex = -1;
  let matchIndex = 0;

  while (valueIndex < value.length) {
    const patternChar = pattern[patternIndex];

    if (
      patternIndex < pattern.length &&
      (patternChar === "?" || patternChar === value[valueIndex])
    ) {
      patternIndex += 1;
      valueIndex += 1;
      continue;
    }

    if (patternIndex < pattern.length && patternChar === "*") {
      starIndex = patternIndex;
      matchIndex = valueIndex;
      patternIndex += 1;
      continue;
    }

    if (starIndex === -1) return false;

    patternIndex = starIndex + 1;
    matchIndex += 1;
    valueIndex = matchIndex;
  }

  while (pattern[patternIndex] === "*") patternIndex += 1;

  return patternIndex === pattern.length;
}

export function validateQuestionShape(question: GradableQuestion): void {
  const { type, correctAnswer } = question;

  if (type === "MCQ_SINGLE" || type === "MCQ_MULTI") {
    if (!question.options || question.options.length < 2) {
      throw new BadRequestException("MCQ questions need at least 2 options");
    }
    const ids = new Set(question.options.map((option) => option.id));

    if (type === "MCQ_SINGLE") {
      if (typeof correctAnswer !== "string" || !ids.has(correctAnswer)) {
        throw new BadRequestException(
          "MCQ_SINGLE correctAnswer must be an option id",
        );
      }
      return;
    }

    if (
      !Array.isArray(correctAnswer) ||
      correctAnswer.length === 0 ||
      !correctAnswer.every((id) => typeof id === "string" && ids.has(id))
    ) {
      throw new BadRequestException(
        "MCQ_MULTI correctAnswer must be a non-empty array of option ids",
      );
    }
    return;
  }

  if (type === "TRUE_FALSE") {
    if (typeof correctAnswer !== "boolean") {
      throw new BadRequestException(
        "TRUE_FALSE correctAnswer must be true or false",
      );
    }
    return;
  }

  if (type === "SHORT_ANSWER") {
    const key = correctAnswer as QuizShortAnswerKey;
    const hasAccepted =
      typeof key === "object" &&
      key !== null &&
      Array.isArray(key.accepted) &&
      key.accepted.length > 0 &&
      key.accepted.every((entry) => typeof entry === "string");
    const hasPattern =
      typeof key === "object" &&
      key !== null &&
      typeof key.pattern === "string" &&
      key.pattern.length > 0;

    if (!hasAccepted && !hasPattern) {
      throw new BadRequestException(
        "SHORT_ANSWER correctAnswer needs accepted answers or a pattern",
      );
    }
    if (hasPattern && (key.pattern?.length ?? 0) > MAX_PATTERN_LENGTH) {
      throw new BadRequestException(
        `A short answer pattern cannot exceed ${MAX_PATTERN_LENGTH} characters`,
      );
    }
    return;
  }

  if (type === "FILL_BLANK") {
    const key = correctAnswer as QuizFillBlankKey;
    const gapsValid =
      typeof key === "object" &&
      key !== null &&
      Array.isArray(key.gaps) &&
      key.gaps.length > 0 &&
      key.gaps.every(
        (gap) =>
          typeof gap === "object" &&
          gap !== null &&
          Array.isArray(gap.accepted) &&
          gap.accepted.length > 0 &&
          gap.accepted.every((entry) => typeof entry === "string"),
      );

    if (!gapsValid) {
      throw new BadRequestException(
        "FILL_BLANK correctAnswer must be { gaps: [{ accepted: [string, …] }, …] }",
      );
    }
    return;
  }

  const numeric = correctAnswer as { value: number; tolerance?: number };
  if (
    typeof numeric !== "object" ||
    numeric === null ||
    Array.isArray(numeric) ||
    typeof numeric.value !== "number" ||
    (numeric.tolerance !== undefined && typeof numeric.tolerance !== "number")
  ) {
    throw new BadRequestException(
      "NUMERICAL correctAnswer must be { value: number, tolerance?: number }",
    );
  }
}
