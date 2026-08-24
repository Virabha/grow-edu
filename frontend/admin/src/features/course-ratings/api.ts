import { apiClient } from "@/lib/api/client";

export type RatingStatus = "PUBLISHED" | "HIDDEN";

export interface RatingAuthor {
  userId: string;
  name: string;
}

export interface CourseRatingItem {
  ratingId: string;
  rating: number;
  title: string | null;
  body: string | null;
  status: RatingStatus;
  hiddenReason: string | null;
  instructorReply: string | null;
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

export interface CourseRatingsSummary {
  items: CourseRatingItem[];
  average: number | null;
  count: number;
  distribution: RatingDistribution;
}

export interface ListRatingsParams {
  batchId?: string;
  rating?: number;
  status?: RatingStatus;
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
};
