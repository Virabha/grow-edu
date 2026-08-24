import type { RichNode } from "@/lib/rich-document";
import { apiClient } from "../client";

export type ProblemKind = "FRONTEND" | "ALGORITHMIC";
export type ProblemStatus = "DRAFT" | "VALIDATED" | "PUBLISHED" | "RETIRED";

export interface ProblemSummary {
  problemId: string;
  kind: ProblemKind;
  title: string;
  slug: string;
  topicId: string | null;
  difficulty: number;
  status: ProblemStatus;
  publishedAt: string | null;
}

export interface TextBlock {
  type: "TEXT";
  text: string;
}

export interface MathBlock {
  type: "MATH";
  latex: string;
}

export interface CodeContentBlock {
  type: "CODE";
  language: string;
  code: string;
}

export interface ImageBlock {
  type: "IMAGE";
  fileId: string;
  alt?: string;
}

export type ContentBlock = TextBlock | MathBlock | CodeContentBlock | ImageBlock;

export interface LanguageEntry {
  language: string;
  starterCode: string;
  timeLimitMs: number;
  memoryLimitMb: number;
}

export interface LearnerCase {
  ordinal: number;
  input: string;
  expectedOutput: string;
  explanation: string | null;
}

export interface LearnerAssertion {
  ordinal: number;
  description: string;
}

export interface ProblemDetail extends ProblemSummary {
  statement: ContentBlock[];
  statementRich: RichNode[] | null;
  constraints: ContentBlock[];
  constraintsRich: RichNode[] | null;
  languages: LanguageEntry[];
  cases: LearnerCase[];
  hiddenCaseCount: number;
  assertions: LearnerAssertion[];
}

export interface VisibleAssertion {
  ordinal: number;
  description: string;
  script: string;
}

export interface AssertionsResponse {
  problemId: string;
  assertions: VisibleAssertion[];
}

export interface DraftResponse {
  problemId: string;
  language: string;
  sourceCode: string;
}

export interface FrontendResultResponse {
  resultId: string;
  problemId: string;
  passed: boolean;
  passedOrdinals: number[];
  totalAssertions: number;
  createdAt: string;
}

export interface PastResult {
  resultId: string;
  passed: boolean;
  passedOrdinals: number[];
  createdAt: string;
}

export interface EditorialResponse {
  problemId: string;
  body: ContentBlock[];
  bodyRich: RichNode[] | null;
  modelSolution: string;
  modelSolutionLanguage: string;
  timeComplexity: string;
  spaceComplexity: string;
}

export type RunKind = "SAMPLE_RUN" | "JUDGE_SUBMISSION" | "REFERENCE_VALIDATION";
export type RunStatus = "PENDING" | "RUNNING" | "COMPLETE";
export type Verdict =
  | "ACCEPTED"
  | "WRONG_ANSWER"
  | "TIME_LIMIT_EXCEEDED"
  | "MEMORY_LIMIT_EXCEEDED"
  | "RUNTIME_ERROR"
  | "COMPILATION_ERROR"
  | "INTERNAL_ERROR";

export interface RunCaseResult {
  ordinal: number;
  visibility: "VISIBLE" | "HIDDEN";
  passed: boolean;
  input: string | null;
  expectedOutput: string | null;
  actualOutput: string | null;
  runtimeMs: number | null;
}

export interface CodeRun {
  runId: string;
  problemId: string;
  kind: RunKind;
  language: string;
  status: RunStatus;
  verdict: Verdict | null;
  failedCaseOrdinal: number | null;
  failureDetail: string | null;
  runtimeMs: number | null;
  memoryKb: number | null;
  queuedAt: string;
  completedAt: string | null;
  cases: RunCaseResult[];
}

export interface SubmissionSummary {
  runId: string;
  language: string;
  sourceCode: string;
  status: RunStatus;
  verdict: Verdict | null;
  queuedAt: string;
  completedAt: string | null;
}

export const codingApi = {
  runSample: (problemId: string, language: string, sourceCode: string) =>
    apiClient
      .post<CodeRun>(`/coding/problems/${problemId}/run`, {
        language,
        sourceCode,
      })
      .then((r) => r.data),

  submitForJudging: (problemId: string, language: string, sourceCode: string) =>
    apiClient
      .post<CodeRun>(`/coding/problems/${problemId}/submit`, {
        language,
        sourceCode,
      })
      .then((r) => r.data),

  getRun: (runId: string) =>
    apiClient.get<CodeRun>(`/coding/runs/${runId}`).then((r) => r.data),

  getSubmissions: (problemId: string) =>
    apiClient
      .get<SubmissionSummary[]>(`/coding/problems/${problemId}/submissions`)
      .then((r) => r.data),

  getProblems: () =>
    apiClient.get<ProblemSummary[]>("/coding/problems").then((r) => r.data),

  getProblem: (problemId: string) =>
    apiClient
      .get<ProblemDetail>(`/coding/problems/${problemId}`)
      .then((r) => r.data),

  getAssertions: (problemId: string) =>
    apiClient
      .get<AssertionsResponse>(`/coding/problems/${problemId}/assertions`)
      .then((r) => r.data),

  saveDraft: (problemId: string, language: string, sourceCode: string) =>
    apiClient
      .put(`/coding/problems/${problemId}/draft`, { language, sourceCode })
      .then((r) => r.data),

  getDraft: (problemId: string, language: string) =>
    apiClient
      .get<DraftResponse>(`/coding/problems/${problemId}/draft`, {
        params: { language },
      })
      .then((r) => r.data),

  submitResult: (problemId: string, passedOrdinals: number[]) =>
    apiClient
      .post<FrontendResultResponse>(
        `/coding/problems/${problemId}/frontend-result`,
        { passedOrdinals },
      )
      .then((r) => r.data),

  getPastResults: (problemId: string) =>
    apiClient
      .get<PastResult[]>(`/coding/problems/${problemId}/frontend-results`)
      .then((r) => r.data),

  giveUp: (problemId: string) =>
    apiClient
      .post(`/coding/problems/${problemId}/give-up`)
      .then((r) => r.data),

  getEditorial: (problemId: string) =>
    apiClient
      .get<EditorialResponse>(`/coding/problems/${problemId}/editorial`)
      .then((r) => r.data),
};
