import {
  pgTable,
  text,
  timestamp,
  boolean,
  decimal,
  integer,
  jsonb,
  index,
  unique,
} from "drizzle-orm/pg-core";
import {
  batchStatusEnum,
  batchDeliveryModeEnum,
  batchInstructorRoleEnum,
  batchEnrollmentStatusEnum,
  batchWaitlistStatusEnum,
  batchEnrollmentSourceEnum,
  batchSessionTypeEnum,
  batchLiveProviderEnum,
  batchSessionStatusEnum,
  batchResourceTypeEnum,
  batchDoubtStatusEnum,
  batchDoubtAnchorTypeEnum,
  batchQuizQuestionTypeEnum,
  batchQuizAttemptStatusEnum,
  lessonTypeEnum,
  lessonStatusEnum,
  batchVisibilityEnum,
  batchReviewStateEnum,
  batchReviewEventEnum,
  courseLevelEnum,
  courseRatingStatusEnum,
} from "./enums";
import { organizationId } from "./organizations";
import type { RichDocument } from "../../common/rich-document/rich-document";

export type { RichDocument };

export interface CourseFaqEntry {
  question: string;
  answer: string;
}

// ─── Batches (PW-style cohorts) ──────────────────────────────────────────────

export const batches = pgTable(
  "batches",
  {
    organizationId: organizationId(),
    batchId: text("batch_id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    description: text("description"),
    shortDescription: text("short_description"),
    targetExam: text("target_exam"),
    language: text("language").notNull().default("English"),
    thumbnail: text("thumbnail"),
    bannerImage: text("banner_image"),
    price: decimal("price", { precision: 10, scale: 2 }).notNull().default("0"),
    compareAtPrice: decimal("compare_at_price", { precision: 10, scale: 2 }),
    currency: text("currency").notNull().default("INR"),
    capacity: integer("capacity"),
    startDate: timestamp("start_date"),
    endDate: timestamp("end_date"),
    descriptionRich: jsonb("description_rich").$type<RichDocument>(),
    level: courseLevelEnum("level"),
    levelId: text("level_id"),
    promoVideoId: text("promo_video_id"),
    outcomes: jsonb("outcomes").$type<string[]>().notNull().default([]),
    requirements: jsonb("requirements").$type<string[]>().notNull().default([]),
    targetAudience: jsonb("target_audience")
      .$type<string[]>()
      .notNull()
      .default([]),
    skills: jsonb("skills").$type<string[]>().notNull().default([]),
    faq: jsonb("faq").$type<CourseFaqEntry[]>().notNull().default([]),
    estimatedDurationMinutes: integer("estimated_duration_minutes"),
    deliveryMode: batchDeliveryModeEnum("delivery_mode")
      .notNull()
      .default("LIVE"),
    selfHostedMeetings: boolean("self_hosted_meetings")
      .notNull()
      .default(false),
    courseFamilyId: text("course_family_id"),
    categoryId: text("category_id"),
    status: batchStatusEnum("status").notNull().default("DRAFT"),
    visibility: batchVisibilityEnum("visibility").notNull().default("PUBLIC"),
    reviewState: batchReviewStateEnum("review_state")
      .notNull()
      .default("DRAFT"),
    isActive: boolean("is_active").notNull().default(true),
    submittedBy: text("submitted_by"),
    submittedAt: timestamp("submitted_at"),
    reviewedBy: text("reviewed_by"),
    reviewedAt: timestamp("reviewed_at"),
    reviewNotes: text("review_notes"),
    certificateDesignId: text("certificate_design_id"),
    awardsCertificate: boolean("awards_certificate").notNull().default(false),
    scheduledPublishAt: timestamp("scheduled_publish_at"),
    goalKey: text("goal_key"),
    levelKey: text("level_key"),
    isDeleted: boolean("is_deleted").notNull().default(false),
    createdBy: text("created_by").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    publishedAt: timestamp("published_at"),
  },
  (table) => ({
    slugIdx: index("batches_slug_idx").on(table.slug),
    slugPerOrg: unique("batches_organization_slug_unique").on(
      table.organizationId,
      table.slug,
    ),
    statusIdx: index("batches_status_idx").on(table.status),
    startDateIdx: index("batches_start_date_idx").on(table.startDate),
    deliveryModeIdx: index("batches_delivery_mode_idx").on(table.deliveryMode),
    courseFamilyIdx: index("batches_course_family_idx").on(
      table.courseFamilyId,
    ),
  }),
);

export const batchReviewers = pgTable(
  "batch_reviewers",
  {
    organizationId: organizationId(),
    batchReviewerId: text("batch_reviewer_id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    batchId: text("batch_id").notNull(),
    reviewerId: text("reviewer_id").notNull(),
    assignedBy: text("assigned_by").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => ({
    batchIdx: index("batch_reviewers_batch_idx").on(table.batchId),
    reviewerIdx: index("batch_reviewers_reviewer_idx").on(table.reviewerId),
    uniquePair: unique("batch_reviewers_batch_reviewer_unique").on(
      table.batchId,
      table.reviewerId,
    ),
  }),
);

export const batchReviewEvents = pgTable(
  "batch_review_events",
  {
    organizationId: organizationId(),
    reviewEventId: text("review_event_id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    batchId: text("batch_id").notNull(),
    event: batchReviewEventEnum("event").notNull(),
    actorId: text("actor_id").notNull(),
    notes: text("notes"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => ({
    batchIdx: index("batch_review_events_batch_idx").on(table.batchId),
    createdIdx: index("batch_review_events_created_idx").on(table.createdAt),
  }),
);

export const batchReviewComments = pgTable(
  "batch_review_comments",
  {
    organizationId: organizationId(),
    commentId: text("comment_id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    batchId: text("batch_id").notNull(),
    subjectId: text("subject_id"),
    lessonId: text("lesson_id"),
    fieldName: text("field_name"),
    body: text("body").notNull(),
    authorId: text("author_id").notNull(),
    resolvedAt: timestamp("resolved_at"),
    resolvedBy: text("resolved_by"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => ({
    batchIdx: index("batch_review_comments_batch_idx").on(table.batchId),
    subjectIdx: index("batch_review_comments_subject_idx").on(table.subjectId),
    lessonIdx: index("batch_review_comments_lesson_idx").on(table.lessonId),
    fieldIdx: index("batch_review_comments_field_idx").on(table.fieldName),
  }),
);

export const batchInstructors = pgTable(
  "batch_instructors",
  {
    organizationId: organizationId(),
    batchInstructorId: text("batch_instructor_id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    batchId: text("batch_id").notNull(),
    instructorId: text("instructor_id").notNull(),
    role: batchInstructorRoleEnum("role").notNull().default("SUBJECT"),
    assignedBy: text("assigned_by"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => ({
    batchIdx: index("batch_instructors_batch_idx").on(table.batchId),
    instructorIdx: index("batch_instructors_instructor_idx").on(
      table.instructorId,
    ),
    uniqueBatchInstructor: unique(
      "batch_instructors_batch_instructor_unique",
    ).on(table.batchId, table.instructorId),
  }),
);

export const batchSubjects = pgTable(
  "batch_subjects",
  {
    organizationId: organizationId(),
    subjectId: text("subject_id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    batchId: text("batch_id").notNull(),
    name: text("name").notNull(),
    color: text("color"),
    displayOrder: integer("display_order").notNull().default(0),
    isDeleted: boolean("is_deleted").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    batchIdx: index("batch_subjects_batch_idx").on(table.batchId),
  }),
);

export const lessons = pgTable(
  "lessons",
  {
    organizationId: organizationId(),
    lessonId: text("lesson_id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    subjectId: text("subject_id").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    type: lessonTypeEnum("type").notNull().default("VIDEO"),
    videoUrl: text("video_url"),
    textContent: text("text_content"),
    resources: jsonb("resources").$type<{ label: string; url: string }[]>(),
    duration: integer("duration"),
    audioUrl: text("audio_url"),
    audioDuration: integer("audio_duration"),
    documentFileKey: text("document_file_key"),
    documentPageCount: integer("document_page_count"),
    documentVersion: integer("document_version").notNull().default(1),
    sessionId: text("session_id"),
    resourceId: text("resource_id"),
    quizId: text("quiz_id"),
    problemId: text("problem_id"),
    assignmentId: text("assignment_id"),
    isFreePreview: boolean("is_free_preview").notNull().default(false),
    status: lessonStatusEnum("status").notNull().default("DRAFT"),
    order: integer("order").notNull(),
    createdBy: text("created_by"),
    submittedAt: timestamp("submitted_at"),
    reviewedBy: text("reviewed_by"),
    reviewedAt: timestamp("reviewed_at"),
    reviewNotes: text("review_notes"),
    publishAt: timestamp("publish_at"),
    isDeleted: boolean("is_deleted").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    subjectIdx: index("lessons_subject_idx").on(table.subjectId),
    problemIdx: index("lessons_problem_idx").on(table.problemId),
    pendingIdx: index("lessons_pending_idx").on(
      table.status,
      table.submittedAt,
    ),
    subjectOrderIdx: index("lessons_subject_order_idx").on(
      table.subjectId,
      table.order,
    ),
  }),
);

export const subjectLessons = pgTable(
  "subject_lessons",
  {
    organizationId: organizationId(),
    placementId: text("placement_id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    subjectId: text("subject_id").notNull(),
    lessonId: text("lesson_id").notNull(),
    order: integer("order").notNull(),
    unlockAt: timestamp("unlock_at"),
    unlockAfterDays: integer("unlock_after_days"),
    isDeleted: boolean("is_deleted").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => ({
    lessonPerSubject: unique("subject_lessons_subject_lesson_unique").on(
      table.subjectId,
      table.lessonId,
    ),
    subjectOrderIdx: index("subject_lessons_subject_order_idx").on(
      table.subjectId,
      table.order,
    ),
    lessonIdx: index("subject_lessons_lesson_idx").on(table.lessonId),
  }),
);

export const lessonProgress = pgTable(
  "lesson_progress",
  {
    organizationId: organizationId(),
    lessonProgressId: text("lesson_progress_id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("user_id").notNull(),
    lessonId: text("lesson_id").notNull(),
    batchId: text("batch_id").notNull(),
    completed: boolean("completed").notNull().default(false),
    completedAt: timestamp("completed_at"),
    timeSpent: integer("time_spent").notNull().default(0),
    lastPosition: integer("last_position"),
    positionRecordedAt: timestamp("position_recorded_at"),
    watchedSeconds: integer("watched_seconds").notNull().default(0),
    listenedSeconds: integer("listened_seconds").notNull().default(0),
    pagesViewed: integer("pages_viewed").notNull().default(0),
    lastAccessed: timestamp("last_accessed").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    userLessonUnique: unique("lesson_progress_user_lesson_unique").on(
      table.userId,
      table.lessonId,
    ),
    userBatchIdx: index("lesson_progress_user_batch_idx").on(
      table.userId,
      table.batchId,
    ),
  }),
);

export const batchEnrollments = pgTable(
  "batch_enrollments",
  {
    organizationId: organizationId(),
    enrollmentId: text("enrollment_id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    batchId: text("batch_id").notNull(),
    userId: text("user_id").notNull(),
    status: batchEnrollmentStatusEnum("status").notNull().default("ACTIVE"),
    source: batchEnrollmentSourceEnum("source")
      .notNull()
      .default("ADMIN_GRANT"),
    accessStartsAt: timestamp("access_starts_at").notNull().defaultNow(),
    accessEndsAt: timestamp("access_ends_at"),
    grantedBy: text("granted_by"),
    paymentId: text("payment_id"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    batchIdx: index("batch_enrollments_batch_idx").on(table.batchId),
    userIdx: index("batch_enrollments_user_idx").on(table.userId),
    uniqueBatchUser: unique("batch_enrollments_batch_user_unique").on(
      table.batchId,
      table.userId,
    ),
  }),
);

export const batchWaitlist = pgTable(
  "batch_waitlist",
  {
    organizationId: organizationId(),
    waitlistId: text("waitlist_id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    batchId: text("batch_id").notNull(),
    userId: text("user_id").notNull(),
    status: batchWaitlistStatusEnum("status").notNull().default("WAITING"),
    joinedAt: timestamp("joined_at").notNull(),
    resolvedAt: timestamp("resolved_at"),
    paymentId: text("payment_id"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => ({
    onePlacePerBatch: unique("batch_waitlist_batch_user_unique").on(
      table.batchId,
      table.userId,
    ),
    queueIdx: index("batch_waitlist_queue_idx").on(
      table.batchId,
      table.status,
      table.joinedAt,
    ),
    userIdx: index("batch_waitlist_user_idx").on(table.userId),
  }),
);

export const batchSessions = pgTable(
  "batch_sessions",
  {
    organizationId: organizationId(),
    sessionId: text("session_id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    batchId: text("batch_id"),
    subjectId: text("subject_id"),
    teacherId: text("teacher_id"),
    title: text("title").notNull(),
    description: text("description"),
    type: batchSessionTypeEnum("type").notNull(),
    liveProvider: batchLiveProviderEnum("live_provider"),
    joinUrl: text("join_url"),
    meetingId: text("meeting_id"),
    meetingPasscode: text("meeting_passcode"),
    scheduledStartAt: timestamp("scheduled_start_at"),
    scheduledEndAt: timestamp("scheduled_end_at"),
    actualStartAt: timestamp("actual_start_at"),
    actualEndAt: timestamp("actual_end_at"),
    status: batchSessionStatusEnum("status").notNull().default("SCHEDULED"),
    externalMeetingRef: text("external_meeting_ref"),
    autoRecord: boolean("auto_record").notNull().default(false),
    recordingVideoId: text("recording_video_id"),
    recordingDurationSeconds: integer("recording_duration_seconds"),
    recordingThumbnail: text("recording_thumbnail"),
    recordingReconAttempts: integer("recording_recon_attempts")
      .notNull()
      .default(0),
    recordingGivenUp: boolean("recording_given_up").notNull().default(false),
    recordingSkippedReason: text("recording_skipped_reason"),
    recordingUrl: text("recording_url"),
    recordingStorageSize: integer("recording_storage_size"),
    recordingDuration: text("recording_duration"),
    recordingRetryAttempts: integer("recording_retry_attempts")
      .notNull()
      .default(0),
    resources: jsonb("resources").$type<{ label: string; url: string }[]>(),
    seriesId: text("series_id"),
    occurrenceIndex: integer("occurrence_index"),
    isDeleted: boolean("is_deleted").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    batchIdx: index("batch_sessions_batch_idx").on(table.batchId),
    subjectIdx: index("batch_sessions_subject_idx").on(table.subjectId),
    scheduledStartIdx: index("batch_sessions_scheduled_start_idx").on(
      table.scheduledStartAt,
    ),
    typeIdx: index("batch_sessions_type_idx").on(table.type),
    seriesIdx: index("batch_sessions_series_idx").on(table.seriesId),
    uniqueSeriesOccurrence: unique(
      "batch_sessions_series_occurrence_unique",
    ).on(table.seriesId, table.occurrenceIndex),
  }),
);

export type JaasRecordingImportStatus = "PROCESSING" | "FAILED" | "COMPLETED";

/** Durable retry state for the short-lived links delivered by JaaS webhooks. */
export const jaasRecordingImports = pgTable(
  "jaas_recording_imports",
  {
    organizationId: organizationId(),
    idempotencyKey: text("idempotency_key").primaryKey(),
    batchSessionId: text("batch_session_id").notNull(),
    fqn: text("fqn").notNull(),
    bunnyVideoId: text("bunny_video_id"),
    status: text("status")
      .$type<JaasRecordingImportStatus>()
      .notNull()
      .default("PROCESSING"),
    leaseToken: text("lease_token"),
    leaseExpiresAt: timestamp("lease_expires_at"),
    attempts: integer("attempts").notNull().default(0),
    lastError: text("last_error"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    uniqueSession: unique("jaas_recording_imports_session_unique").on(
      table.batchSessionId,
    ),
  }),
);

export type JibriWorkerStatus =
  | "PENDING"
  | "BOOTING"
  | "READY"
  | "RECORDING"
  | "UPLOADING"
  | "COMPLETED"
  | "FAILED"
  | "DESTROYED";

export const jibriWorkers = pgTable(
  "jibri_workers",
  {
    organizationId: organizationId(),
    workerId: text("worker_id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    batchSessionId: text("batch_session_id").notNull(),
    batchId: text("batch_id").notNull(),
    roomName: text("room_name").notNull(),
    status: text("status")
      .$type<JibriWorkerStatus>()
      .notNull()
      .default("PENDING"),
    providerServerId: text("provider_server_id"),
    ipAddress: text("ip_address"),
    bootstrapTokenHash: text("bootstrap_token_hash").notNull(),
    bootstrapUsedAt: timestamp("bootstrap_used_at"),
    bunnyVideoId: text("bunny_video_id"),
    firstParticipantAt: timestamp("first_participant_at"),
    recordingStartedAt: timestamp("recording_started_at"),
    uploadedAt: timestamp("uploaded_at"),
    destroyedAt: timestamp("destroyed_at"),
    idleDeadlineAt: timestamp("idle_deadline_at").notNull(),
    reapAt: timestamp("reap_at").notNull(),
    attempts: integer("attempts").notNull().default(0),
    lastError: text("last_error"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    uniqueSession: unique("jibri_workers_session_unique").on(
      table.batchSessionId,
    ),
    statusIdx: index("jibri_workers_status_idx").on(table.status),
    reapIdx: index("jibri_workers_reap_idx").on(table.status, table.reapAt),
  }),
);

export const batchRecordingConsents = pgTable(
  "batch_recording_consents",
  {
    organizationId: organizationId(),
    consentId: text("consent_id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    batchId: text("batch_id").notNull(),
    userId: text("user_id").notNull(),
    acknowledgedAt: timestamp("acknowledged_at").notNull().defaultNow(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => ({
    uniqueBatchUser: unique("batch_recording_consents_batch_user_unique").on(
      table.batchId,
      table.userId,
    ),
    userIdx: index("batch_recording_consents_user_idx").on(table.userId),
  }),
);

export const batchRecurrenceSeries = pgTable(
  "batch_recurrence_series",
  {
    organizationId: organizationId(),
    seriesId: text("series_id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    batchId: text("batch_id").notNull(),
    title: text("title").notNull(),
    subjectId: text("subject_id"),
    teacherId: text("teacher_id"),
    liveProvider: batchLiveProviderEnum("live_provider"),
    joinUrl: text("join_url"),
    daysOfWeek: integer("days_of_week").array().notNull(),
    startTimeUtc: text("start_time_utc").notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
    windowStartAt: timestamp("window_start_at").notNull(),
    windowEndAt: timestamp("window_end_at"),
    lookAheadDays: integer("look_ahead_days").notNull().default(28),
    isDeleted: boolean("is_deleted").notNull().default(false),
    createdBy: text("created_by").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    batchIdx: index("batch_recurrence_series_batch_idx").on(table.batchId),
  }),
);

export const batchAnnouncements = pgTable(
  "batch_announcements",
  {
    organizationId: organizationId(),
    announcementId: text("announcement_id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    batchId: text("batch_id").notNull(),
    authorId: text("author_id").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    pinned: boolean("pinned").notNull().default(false),
    isDeleted: boolean("is_deleted").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    batchIdx: index("batch_announcements_batch_idx").on(table.batchId),
    createdAtIdx: index("batch_announcements_created_at_idx").on(
      table.createdAt,
    ),
  }),
);

// ─── Batch resources (DPP / Notes / Reference) ──────────────────────────────

export const batchResources = pgTable(
  "batch_resources",
  {
    organizationId: organizationId(),
    resourceId: text("resource_id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    batchId: text("batch_id").notNull(),
    subjectId: text("subject_id"),
    title: text("title").notNull(),
    description: text("description"),
    type: batchResourceTypeEnum("type").notNull(),
    fileKey: text("file_key").notNull(),
    fileSize: integer("file_size"),
    pageCount: integer("page_count"),
    dayNumber: integer("day_number"),
    lessonId: text("lesson_id"),
    attachedToLessonId: text("attached_to_lesson_id"),
    publishAt: timestamp("publish_at"),
    isDownloadable: boolean("is_downloadable").notNull().default(false),
    uploadedBy: text("uploaded_by").notNull(),
    isDeleted: boolean("is_deleted").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    batchIdx: index("batch_resources_batch_idx").on(table.batchId),
    typeIdx: index("batch_resources_type_idx").on(table.type),
    subjectIdx: index("batch_resources_subject_idx").on(table.subjectId),
    attachedIdx: index("batch_resources_attached_idx").on(
      table.attachedToLessonId,
    ),
  }),
);

// ─── Doubts ─────────────────────────────────────────────────────────────────

export const batchDoubts = pgTable(
  "batch_doubts",
  {
    organizationId: organizationId(),
    doubtId: text("doubt_id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    batchId: text("batch_id").notNull(),
    subjectId: text("subject_id"),
    anchorType: batchDoubtAnchorTypeEnum("anchor_type")
      .notNull()
      .default("BATCH"),
    anchorId: text("anchor_id"),
    askedBy: text("asked_by").notNull(),
    assignedTo: text("assigned_to"),
    assignedAt: timestamp("assigned_at"),
    assignedBy: text("assigned_by"),
    title: text("title").notNull(),
    body: text("body").notNull(),
    answeredAt: timestamp("answered_at"),
    staleWarnedAt: timestamp("stale_warned_at"),
    attachments: jsonb("attachments").$type<string[]>().default([]),
    status: batchDoubtStatusEnum("status").notNull().default("OPEN"),
    replyCount: integer("reply_count").notNull().default(0),
    consentToAttribution: boolean("consent_to_attribution")
      .notNull()
      .default(false),
    promotedReplyId: text("promoted_reply_id"),
    promotedAt: timestamp("promoted_at"),
    promotedBy: text("promoted_by"),
    isDeleted: boolean("is_deleted").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    batchIdx: index("batch_doubts_batch_idx").on(table.batchId),
    statusIdx: index("batch_doubts_status_idx").on(table.status),
    askedByIdx: index("batch_doubts_asked_by_idx").on(table.askedBy),
    assignedIdx: index("batch_doubts_assigned_idx").on(
      table.assignedTo,
      table.status,
    ),
    promotedIdx: index("batch_doubts_promoted_idx").on(
      table.batchId,
      table.promotedAt,
    ),
    anchorIdx: index("batch_doubts_anchor_idx").on(
      table.anchorType,
      table.anchorId,
    ),
  }),
);

export const batchDoubtReplies = pgTable(
  "batch_doubt_replies",
  {
    organizationId: organizationId(),
    replyId: text("reply_id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    doubtId: text("doubt_id").notNull(),
    authorId: text("author_id").notNull(),
    body: text("body").notNull(),
    bodyRich: jsonb("body_rich").$type<RichDocument>(),
    attachments: jsonb("attachments").$type<string[]>().default([]),
    isOfficial: boolean("is_official").notNull().default(false),
    isDeleted: boolean("is_deleted").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    doubtIdx: index("batch_doubt_replies_doubt_idx").on(table.doubtId),
  }),
);

// ─── Attendance ─────────────────────────────────────────────────────────────

export const batchAttendance = pgTable(
  "batch_attendance",
  {
    organizationId: organizationId(),
    attendanceId: text("attendance_id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    batchId: text("batch_id").notNull(),
    sessionId: text("session_id").notNull(),
    userId: text("user_id").notNull(),
    joinedAt: timestamp("joined_at").notNull().defaultNow(),
    durationSeconds: integer("duration_seconds"),
    source: text("source").notNull().default("SELF_REPORTED"),
    correctedBy: text("corrected_by"),
    correctedAt: timestamp("corrected_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => ({
    batchIdx: index("batch_attendance_batch_idx").on(table.batchId),
    sessionIdx: index("batch_attendance_session_idx").on(table.sessionId),
    userIdx: index("batch_attendance_user_idx").on(table.userId),
    uniqueSessionUser: unique("batch_attendance_session_user_unique").on(
      table.sessionId,
      table.userId,
    ),
  }),
);

// ─── Quizzes ────────────────────────────────────────────────────────────────

export const batchQuizzes = pgTable(
  "batch_quizzes",
  {
    organizationId: organizationId(),
    quizId: text("quiz_id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    batchId: text("batch_id").notNull(),
    subjectId: text("subject_id"),
    title: text("title").notNull(),
    description: text("description"),
    durationMinutes: integer("duration_minutes").notNull().default(30),
    maxAttempts: integer("max_attempts").notNull().default(1),
    negativeMarkPercent: decimal("negative_mark_percent", {
      precision: 5,
      scale: 2,
    })
      .notNull()
      .default("0"),
    passingPercent: decimal("passing_percent", { precision: 5, scale: 2 })
      .notNull()
      .default("40"),
    showLeaderboard: boolean("show_leaderboard").notNull().default(true),
    showSolutions: boolean("show_solutions").notNull().default(true),
    version: integer("version").notNull().default(1),
    opensAt: timestamp("opens_at"),
    closesAt: timestamp("closes_at"),
    publishedAt: timestamp("published_at"),
    isDeleted: boolean("is_deleted").notNull().default(false),
    createdBy: text("created_by").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    batchIdx: index("batch_quizzes_batch_idx").on(table.batchId),
    subjectIdx: index("batch_quizzes_subject_idx").on(table.subjectId),
  }),
);

export interface QuizShortAnswerKey {
  accepted: string[];
  pattern?: string;
}

export interface QuizFillBlankKey {
  gaps: Array<{ accepted: string[] }>;
}

export type QuizCorrectAnswer =
  | string
  | string[]
  | boolean
  | { value: number; tolerance?: number }
  | QuizShortAnswerKey
  | QuizFillBlankKey;

export const batchQuizQuestions = pgTable(
  "batch_quiz_questions",
  {
    organizationId: organizationId(),
    questionId: text("question_id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    quizId: text("quiz_id").notNull(),
    order: integer("order").notNull(),
    type: batchQuizQuestionTypeEnum("type").notNull(),
    prompt: text("prompt").notNull(),
    // For MCQ: array of {id, text}; for NUMERICAL: empty
    options: jsonb("options")
      .$type<Array<{ id: string; text: string }>>()
      .default([]),
    correctAnswer: jsonb("correct_answer").$type<QuizCorrectAnswer>().notNull(),
    allowPartialCredit: boolean("allow_partial_credit")
      .notNull()
      .default(false),
    marks: decimal("marks", { precision: 6, scale: 2 }).notNull().default("1"),
    explanation: text("explanation"),
    promptRich: jsonb("prompt_rich").$type<RichDocument>(),
    explanationRich: jsonb("explanation_rich").$type<RichDocument>(),
    isDeleted: boolean("is_deleted").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    quizIdx: index("batch_quiz_questions_quiz_idx").on(table.quizId),
  }),
);

export const batchQuizAttempts = pgTable(
  "batch_quiz_attempts",
  {
    organizationId: organizationId(),
    attemptId: text("attempt_id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    quizId: text("quiz_id").notNull(),
    userId: text("user_id").notNull(),
    quizVersion: integer("quiz_version").notNull().default(1),
    attemptNo: integer("attempt_no").notNull().default(1),
    status: batchQuizAttemptStatusEnum("status")
      .notNull()
      .default("IN_PROGRESS"),
    startedAt: timestamp("started_at").notNull().defaultNow(),
    submittedAt: timestamp("submitted_at"),
    expiresAt: timestamp("expires_at").notNull(),
    score: decimal("score", { precision: 8, scale: 2 }),
    maxScore: decimal("max_score", { precision: 8, scale: 2 }),
    correctCount: integer("correct_count").default(0),
    wrongCount: integer("wrong_count").default(0),
    skippedCount: integer("skipped_count").default(0),
    answers: jsonb("answers")
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    quizIdx: index("batch_quiz_attempts_quiz_idx").on(table.quizId),
    userIdx: index("batch_quiz_attempts_user_idx").on(table.userId),
    quizUserIdx: index("batch_quiz_attempts_quiz_user_idx").on(
      table.quizId,
      table.userId,
    ),
    attemptNoUnique: unique("batch_quiz_attempts_quiz_user_attempt_unique").on(
      table.quizId,
      table.userId,
      table.attemptNo,
    ),
  }),
);

// ─── Batch certificates ─────────────────────────────────────────────────────

export const batchCertificates = pgTable(
  "batch_certificates",
  {
    organizationId: organizationId(),
    certificateId: text("certificate_id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    batchId: text("batch_id").notNull(),
    userId: text("user_id").notNull(),
    certificateNumber: text("certificate_number").notNull(),
    verificationCode: text("verification_code")
      .notNull()
      .$defaultFn(() => crypto.randomUUID().replace(/-/g, "")),
    issuedAt: timestamp("issued_at").notNull().defaultNow(),
    revokedAt: timestamp("revoked_at"),
    revokedBy: text("revoked_by"),
    revocationReason: text("revocation_reason"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}),
  },
  (table) => ({
    batchIdx: index("batch_certificates_batch_idx").on(table.batchId),
    userIdx: index("batch_certificates_user_idx").on(table.userId),
    verificationCodeUnique: unique("batch_certificates_verification_unique").on(
      table.verificationCode,
    ),
    certificateNumberPerOrg: unique(
      "batch_certificates_organization_number_unique",
    ).on(table.organizationId, table.certificateNumber),
    uniqueBatchUser: unique("batch_certificates_batch_user_unique").on(
      table.batchId,
      table.userId,
    ),
  }),
);

export const courseRatings = pgTable(
  "course_ratings",
  {
    organizationId: organizationId(),
    ratingId: text("rating_id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    batchId: text("batch_id").notNull(),
    userId: text("user_id").notNull(),
    rating: integer("rating").notNull(),
    title: text("title"),
    body: text("body"),
    status: courseRatingStatusEnum("status").notNull().default("PUBLISHED"),
    hiddenBy: text("hidden_by"),
    hiddenReason: text("hidden_reason"),
    instructorReply: text("instructor_reply"),
    repliedBy: text("replied_by"),
    repliedAt: timestamp("replied_at"),
    isDeleted: boolean("is_deleted").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    onePerLearner: unique("course_ratings_batch_user_unique").on(
      table.batchId,
      table.userId,
    ),
    batchIdx: index("course_ratings_batch_idx").on(
      table.batchId,
      table.status,
      table.createdAt,
    ),
    ratingIdx: index("course_ratings_rating_idx").on(table.rating),
  }),
);

export const batchQuizAttemptGrants = pgTable(
  "batch_quiz_attempt_grants",
  {
    organizationId: organizationId(),
    grantId: text("grant_id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    quizId: text("quiz_id").notNull(),
    userId: text("user_id").notNull(),
    extraAttempts: integer("extra_attempts").notNull().default(1),
    grantedBy: text("granted_by").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    quizUserUnique: unique("batch_quiz_attempt_grants_quiz_user_unique").on(
      table.quizId,
      table.userId,
    ),
    quizIdx: index("batch_quiz_attempt_grants_quiz_idx").on(table.quizId),
    userIdx: index("batch_quiz_attempt_grants_user_idx").on(table.userId),
  }),
);
