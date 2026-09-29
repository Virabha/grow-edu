export type NotificationType =
  | "BATCH_ANNOUNCEMENT"
  | "BATCH_DOUBT_REPLY"
  | "BATCH_SESSION_SCHEDULED"
  | "BATCH_QUIZ_PUBLISHED"
  | "BATCH_RESOURCE_ADDED"
  | "BATCH_ENROLLMENT"
  | "BATCH_CERTIFICATE"
  | "PAYMENT_APPROVED"
  | "PAYMENT_REJECTED"
  | "WEEKLY_REPORT_CARD"
  | "BADGE_AWARDED"
  | "PARENT_LINK_REQUEST"
  | "DAILY_REVIEW_DUE"
  | "CODE_VERDICT"
  | "PROJECT_MILESTONE_REVIEWED"
  | "PATH_CERTIFICATE"
  | "COURSE_REVIEW_REQUESTED"
  | "COURSE_APPROVED"
  | "COURSE_CHANGES_REQUESTED"
  | "GENERIC";

export interface Notification {
  notificationId: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string | null;
  link: string | null;
  batchId: string | null;
  read: boolean;
  createdAt: string;
}

export interface NotificationsResponse {
  data: Notification[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
  unread: number;
}
