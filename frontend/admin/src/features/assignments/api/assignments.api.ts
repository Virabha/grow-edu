import { apiClient } from "@/lib/api/client";

export type AssignmentSubmissionType = "FILE" | "TEXT" | "LINK";

export interface AssignmentListItem {
  id: string;
  title: string;
  batchId: string;
  batchTitle: string | null;
  submissionType: AssignmentSubmissionType;
  dueAt: string | null;
  isPublished: boolean;
  submissions: number;
  graded: number;
}

export interface AssignmentDetail {
  id: string;
  batchId: string;
  instructorId: string;
  title: string;
  instructions: string | null;
  submissionType: AssignmentSubmissionType;
  maxMarks: number;
  passMarks: number;
  dueAt: string | null;
  allowResubmission: boolean;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
  batchTitle: string | null;
}

export interface PaginatedAssignments {
  data: AssignmentListItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface CreateAssignmentDto {
  title: string;
  batchId: string;
  submissionType: AssignmentSubmissionType;
  maxMarks: number;
  passMarks: number;
  instructions?: string;
  dueAt?: string | null;
}

export interface UpdateAssignmentDto {
  title?: string;
  submissionType?: AssignmentSubmissionType;
  maxMarks?: number;
  passMarks?: number;
  instructions?: string;
  dueAt?: string | null;
}

export const assignmentsApi = {
  list: async (params?: { limit?: number }): Promise<PaginatedAssignments> => {
    const response = await apiClient.get<PaginatedAssignments>("/assignments", {
      params: { limit: params?.limit ?? 100 },
    });
    return response.data;
  },

  getById: async (id: string): Promise<AssignmentDetail> => {
    const response = await apiClient.get<AssignmentDetail>(`/assignments/${id}`);
    return response.data;
  },

  create: async (dto: CreateAssignmentDto): Promise<AssignmentDetail> => {
    const response = await apiClient.post<AssignmentDetail>("/assignments", dto);
    return response.data;
  },

  update: async (id: string, dto: UpdateAssignmentDto): Promise<AssignmentDetail> => {
    const response = await apiClient.patch<AssignmentDetail>(`/assignments/${id}`, dto);
    return response.data;
  },
};
