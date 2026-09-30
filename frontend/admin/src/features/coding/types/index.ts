import type { RichNode } from "@/lib/rich-document";

export type ProblemKind = "FRONTEND" | "ALGORITHMIC";
export type ProblemStatus = "DRAFT" | "VALIDATED" | "PUBLISHED";
export type BlockVisibility = "VISIBLE" | "HIDDEN";

export type ContentBlock =
  | { type: "TEXT"; text: string }
  | { type: "MATH"; latex: string }
  | { type: "CODE"; language: string; code: string }
  | { type: "IMAGE"; fileId: string; alt?: string };

export interface ProblemSummary {
  problemId: string;
  title: string;
  slug: string;
  kind: ProblemKind;
  difficulty: number | null;
  status: ProblemStatus;
  topicId: string | null;
}

export interface ProblemLanguage {
  language: string;
  starterCode: string | null;
  referenceSolution: string | null;
  timeLimitMs: number | null;
  memoryLimitMb: number | null;
}

export interface ProblemCase {
  ordinal: number;
  visibility: BlockVisibility;
  input: string;
  expectedOutput: string;
  explanation: string | null;
}

export interface ProblemAssertion {
  ordinal: number;
  visibility: BlockVisibility;
  description: string;
  script: string;
}

export interface ProblemEditorial {
  modelSolution: string | null;
  modelSolutionLanguage: string | null;
  timeComplexity: string | null;
  spaceComplexity: string | null;
  body: ContentBlock[];
  bodyRich: RichNode[] | null;
}

export interface ProblemDetail {
  problemId: string;
  title: string;
  slug: string;
  kind: ProblemKind;
  difficulty: number | null;
  status: ProblemStatus;
  topicId: string | null;
  createdBy: string;
  statement: ContentBlock[];
  statementRich: RichNode[] | null;
  constraints: ContentBlock[];
  constraintsRich: RichNode[] | null;
  languages: ProblemLanguage[];
  cases: ProblemCase[];
  assertions: ProblemAssertion[];
  editorial: ProblemEditorial | null;
}

export interface LanguageOption {
  key: string;
  label: string;
  starterTemplate?: string;
}

export interface CreateProblemDto {
  title: string;
  slug: string;
  kind?: ProblemKind;
  topicId?: string;
  difficulty?: number;
  statement: RichNode[];
  constraints: RichNode[];
}

export type UpdateProblemDto = Partial<CreateProblemDto>;

export interface UpsertLanguageDto {
  language: string;
  starterCode?: string;
  referenceSolution?: string;
  timeLimitMs?: number;
  memoryLimitMb?: number;
}

export interface UpsertCaseDto {
  ordinal: number;
  visibility: BlockVisibility;
  input: string;
  expectedOutput: string;
  explanation?: string;
}

export interface UpsertAssertionDto {
  ordinal: number;
  visibility: BlockVisibility;
  description: string;
  script: string;
}

export interface UpsertEditorialDto {
  modelSolution: string;
  modelSolutionLanguage: string;
  timeComplexity: string;
  spaceComplexity: string;
  body: RichNode[];
}

export interface ExecutionStatus {
  provider: "judge0" | "http";
  configured: boolean;
  reachable: boolean | null;
  message: string;
}
