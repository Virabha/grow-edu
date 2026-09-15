import { apiClient } from "@/lib/api/client";

export type RatingStatus = "PUBLISHED" | "HIDDEN";

export interface RatingAuthor {
  userId: string;
  name: string;
  email: string | null;
}

export interface CourseRatingItem {
  ratingId: string;
  rating: number;
  title: string | null;
  body: string | null;
  status: RatingStatus;
  hiddenBy: string | null;
  hiddenReason: string | null;
  instructorReply: string | null;
  repliedAt: string | null;
  createdAt: string;
  batchId: string;
  batchTitle: string | undefined;
  author: RatingAuthor | null;
}

export interface RatingDistribution {
  "1": number;
  "2": number;
  "3": number;
  "4": number;
  "5": number;
}

export interface RatingsPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CourseRatingsSummary {
  items: CourseRatingItem[];
  average: number | null;
  count: number;
  distribution: RatingDistribution;
  hiddenCount?: number;
  pagination?: RatingsPagination;
}

export interface ListRatingsParams {
  batchId?: string;
  rating?: number;
  status?: RatingStatus;
  q?: string;
  page?: number;
  limit?: number;
}

export const courseRatingsApi = {
  list: (params: ListRatingsParams): Promise<CourseRatingsSummary> =>
    apiClient
      .get<CourseRatingsSummary>("/admin/course-ratings", { params })
      .then((r) => r.data),

  hide: (ratingId: string, reason: string): Promise<CourseRatingItem> =>
    apiClient
      .post<CourseRatingItem>(`/admin/course-ratings/${ratingId}/hide`, {
        reason,
      })
      .then((r) => r.data),

  publish: (ratingId: string): Promise<CourseRatingItem> =>
    apiClient
      .post<CourseRatingItem>(`/admin/course-ratings/${ratingId}/publish`, {})
      .then((r) => r.data),

  reply: (ratingId: string, body: string): Promise<CourseRatingItem> =>
    apiClient
      .post<CourseRatingItem>(`/admin/course-ratings/${ratingId}/reply`, {
        body,
      })
      .then((r) => r.data),
};
