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
  constraints: ContentBlock[];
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
  modelSolution: string;
  modelSolutionLanguage: string;
  timeComplexity: string;
  spaceComplexity: string;
}

export const codingApi = {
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
