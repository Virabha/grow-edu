import { apiClient } from "@/lib/api/client";
import type {
  ExecutionStatus,
  ProblemSummary,
  ProblemDetail,
  LanguageOption,
  CreateProblemDto,
  UpdateProblemDto,
  UpsertLanguageDto,
  UpsertCaseDto,
  UpsertAssertionDto,
  UpsertEditorialDto,
} from "../types";

export const codingApi = {
  listProblems: () =>
    apiClient.get<ProblemSummary[]>("/coding/problems").then((r) => r.data),

  getLanguages: () =>
    apiClient.get<LanguageOption[]>("/coding/problems/languages").then((r) => r.data),

  getExecutionStatus: () =>
    apiClient.get<ExecutionStatus>("/coding/execution/status").then((r) => r.data),

  getProblem: (problemId: string) =>
    apiClient.get<ProblemDetail>(`/coding/problems/${problemId}`).then((r) => r.data),

  createProblem: (dto: CreateProblemDto) =>
    apiClient.post<ProblemDetail>("/coding/problems", dto).then((r) => r.data),

  updateProblem: (problemId: string, dto: UpdateProblemDto) =>
    apiClient.put<ProblemDetail>(`/coding/problems/${problemId}`, dto).then((r) => r.data),

  upsertLanguage: (problemId: string, dto: UpsertLanguageDto) =>
    apiClient
      .put<ProblemDetail>(`/coding/problems/${problemId}/languages`, dto)
      .then((r) => r.data),

  upsertCase: (problemId: string, dto: UpsertCaseDto) =>
    apiClient
      .put<ProblemDetail>(`/coding/problems/${problemId}/cases`, dto)
      .then((r) => r.data),

  upsertAssertion: (problemId: string, dto: UpsertAssertionDto) =>
    apiClient
      .put<ProblemDetail>(`/coding/problems/${problemId}/assertions`, dto)
      .then((r) => r.data),

  upsertEditorial: (problemId: string, dto: UpsertEditorialDto) =>
    apiClient
      .put<ProblemDetail>(`/coding/problems/${problemId}/editorial`, dto)
      .then((r) => r.data),

  validateProblem: (problemId: string, language: string) =>
    apiClient
      .post<{ success: boolean }>(
        `/coding/problems/${problemId}/validate`,
        null,
        { params: { language } },
      )
      .then((r) => r.data),

  publishProblem: (problemId: string) =>
    apiClient
      .post<ProblemDetail>(`/coding/problems/${problemId}/publish`, {})
      .then((r) => r.data),
};
