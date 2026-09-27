import { Module } from "@nestjs/common";

import { AppCacheModule } from "../cache/cache.module";
import { CdnModule } from "../cdn/cdn.module";
import { CertificateTemplateModule } from "../certificate-template/certificate-template.module";
import { DatabaseModule } from "../database/database.module";
import { DatabaseService } from "../database/database.service";
import { EmailModule } from "../email/email.module";
import { FilesModule } from "../files/files.module";
import { PaymentModule } from "../payment/payment.module";
import { ComposioService } from "../common/composio.service";
import { UserGoogleConnectionService } from "../users/google-connection.service";
import { BatchAccessService } from "./access/batch-access.service";
import { GoogleMeetProvider } from "./scheduling/google-meet.provider";
import { GoogleDriveRecordingWatcherService } from "./scheduling/google-drive-recording-watcher.service";
import { JitsiMeetingProvider } from "./scheduling/jitsi-meeting.provider";
import { ZoomMeetingProvider } from "./scheduling/zoom-meeting.provider";
import { ZoomConnectionService } from "./scheduling/zoom-connection.service";
import { ZoomRecordingProvider } from "./scheduling/zoom-recording.provider";
import { CourseRatingService } from "./engagement/course-rating.service";
import { CourseRatingController } from "./engagement/course-rating.controller";
import { ZoomConnectionController } from "./scheduling/zoom-connection.controller";
import { CompositeMeetingProvider } from "./scheduling/composite-meeting.provider";
import { HttpZoomApi } from "./scheduling/http-zoom-api";
import { ZOOM_API } from "./scheduling/zoom-api";
import { MEETING_PROVIDER } from "./scheduling/meeting-provider";
import { AuthoringCapabilityService } from "./access/authoring-capability.service";
import { BatchCapacityService } from "./access/batch-capacity.service";
import { BatchAssessmentController } from "./assessment/batch-assessment.controller";
import { BatchAssessmentService } from "./assessment/batch-assessment.service";
import { BatchMediaService } from "./batch-media.service";
import { BatchCatalogueController } from "./catalogue/batch-catalogue.controller";
import { BatchCatalogueService } from "./catalogue/batch-catalogue.service";
import { CurriculumService } from "./catalogue/curriculum.service";
import { RichLessonService } from "./catalogue/rich-lesson.service";
import { CertificateController } from "./certificates/certificate.controller";
import { CertificateIssuanceService } from "./certificates/certificate-issuance.service";
import { CertificateService } from "./certificates/certificate.service";
import { CertificateVerificationController } from "./certificates/certificate-verification.controller";
import { CompletionCriteriaController } from "./certificates/completion-criteria.controller";
import { CompletionCriteriaService } from "./certificates/completion-criteria.service";
import { BatchEngagementController } from "./engagement/batch-engagement.controller";
import { BatchEngagementService } from "./engagement/batch-engagement.service";
import {
  DoubtAnswerController,
  AiDoubtReportController,
} from "./engagement/doubt-answer.controller";
import { DoubtAnswerService } from "./engagement/doubt-answer.service";
import { DoubtGroundingService } from "./engagement/doubt-grounding.service";
import { DoubtInboxController } from "./engagement/doubt-inbox.controller";
import { DoubtInboxService } from "./engagement/doubt-inbox.service";
import { BatchEnrolmentController } from "./enrolment/batch-enrolment.controller";
import { BatchEnrolmentService } from "./enrolment/batch-enrolment.service";
import { ContinueLearningService } from "./enrolment/continue-learning.service";
import { LessonProgressService } from "./enrolment/lesson-progress.service";
import { TransferService } from "./enrolment/transfer.service";
import { WaitlistController } from "./enrolment/waitlist.controller";
import { WaitlistService } from "./enrolment/waitlist.service";
import { BatchLifecycleService } from "./lifecycle/batch-lifecycle.service";
import { ApprovalsController } from "./lifecycle/approvals.controller";
import { ApprovalsService } from "./lifecycle/approvals.service";
import { PublicationService } from "./lifecycle/publication.service";
import { CourseReviewController } from "./lifecycle/course-review.controller";
import { CourseReviewService } from "./lifecycle/course-review.service";
import { ReviewCommentService } from "./lifecycle/review-comment.service";
import { CloneBatchController } from "./lifecycle/clone-batch.controller";
import { CloneBatchService } from "./lifecycle/clone-batch.service";
import { BatchReportingController } from "./reporting/batch-reporting.controller";
import { BatchReportingService } from "./reporting/batch-reporting.service";
import { StudentFeedbackController } from "./reporting/student-feedback.controller";
import { StudentFeedbackService } from "./reporting/student-feedback.service";
import { ReportScheduleService } from "./reporting/report-schedule.service";
import { CorporateReportController } from "./reporting/corporate-report.controller";
import { CorporateReportService } from "./reporting/corporate-report.service";
import { ExportJobService } from "./reporting/export-job.service";
import { RecurrenceController } from "./scheduling/recurrence.controller";
import { RecurrenceService } from "./scheduling/recurrence.service";
import { VideoEncodingModule } from "../video-encoding/video-encoding.module";
import { BatchSchedulingController } from "./scheduling/batch-scheduling.controller";
import { BatchSchedulingService } from "./scheduling/batch-scheduling.service";
import { RECORDING_PROVIDER } from "./scheduling/recording-provider";
import { RecordingService } from "./scheduling/recording.service";
import { ReminderService } from "./scheduling/reminder.service";
import { TimetableService } from "./scheduling/timetable.service";
import { JaasRecordingWebhookController } from "./scheduling/jaas-recording-webhook.controller";
import { JaasRecordingIngestService } from "./scheduling/jaas-recording-ingest.service";
import { HETZNER_CLIENT, HttpHetznerClient } from "./scheduling/hetzner-client";
import { JibriWorkerService } from "./scheduling/jibri-worker.service";
import { JibriBootstrapService } from "./scheduling/jibri-bootstrap.service";
import { JibriBootstrapController } from "./scheduling/jibri-bootstrap.controller";
import { ProsodyAttendanceService } from "./scheduling/prosody-attendance.service";
import { ProsodyAttendanceController } from "./scheduling/prosody-attendance.controller";
import { RecordingConsentService } from "./scheduling/recording-consent.service";
import { RecordingArchiveService } from "./scheduling/recording-archive.service";

@Module({
  imports: [
    DatabaseModule,
    FilesModule,
    CdnModule,
    AppCacheModule,
    EmailModule,
    PaymentModule,
    CertificateTemplateModule,
    VideoEncodingModule,
  ],
  controllers: [
    BatchEnrolmentController,
    WaitlistController,
    ApprovalsController,
    CourseReviewController,
    BatchReportingController,
    StudentFeedbackController,
    BatchSchedulingController,
    RecurrenceController,
    BatchAssessmentController,
    BatchEngagementController,
    DoubtAnswerController,
    AiDoubtReportController,
    DoubtInboxController,
    CertificateController,
    CertificateVerificationController,
    CompletionCriteriaController,
    BatchCatalogueController,
    CloneBatchController,
    ZoomConnectionController,
    CourseRatingController,
    CorporateReportController,
    JaasRecordingWebhookController,
    JibriBootstrapController,
    ProsodyAttendanceController,
  ],
  providers: [
    CourseReviewService,
    ReviewCommentService,
    BatchAccessService,
    AuthoringCapabilityService,
    BatchCapacityService,
    BatchMediaService,
    BatchCatalogueService,
    RichLessonService,
    CurriculumService,
    BatchEnrolmentService,
    LessonProgressService,
    ContinueLearningService,
    WaitlistService,
    TransferService,
    BatchLifecycleService,
    ApprovalsService,
    PublicationService,
    BatchSchedulingService,
    RecordingService,
    CourseRatingService,
    ZoomRecordingProvider,
    { provide: RECORDING_PROVIDER, useExisting: ZoomRecordingProvider },
    DatabaseService,
    ComposioService,
    UserGoogleConnectionService,
    GoogleMeetProvider,
    GoogleDriveRecordingWatcherService,
    JitsiMeetingProvider,
    ZoomMeetingProvider,
    ZoomConnectionService,
    { provide: ZOOM_API, useClass: HttpZoomApi },
    CompositeMeetingProvider,
    { provide: MEETING_PROVIDER, useExisting: CompositeMeetingProvider },
    ReminderService,
    TimetableService,
    RecurrenceService,
    BatchAssessmentService,
    BatchEngagementService,
    DoubtGroundingService,
    DoubtAnswerService,
    DoubtInboxService,
    BatchReportingService,
    StudentFeedbackService,
    ReportScheduleService,
    CertificateService,
    CertificateIssuanceService,
    CompletionCriteriaService,
    CloneBatchService,
    CorporateReportService,
    ExportJobService,
    JaasRecordingIngestService,
    { provide: HETZNER_CLIENT, useClass: HttpHetznerClient },
    JibriWorkerService,
    JibriBootstrapService,
    ProsodyAttendanceService,
    RecordingConsentService,
    RecordingArchiveService,
  ],
  exports: [
    BatchAccessService,
    AuthoringCapabilityService,
    BatchEnrolmentService,
    LessonProgressService,
    CertificateService,
  ],
})
export class BatchesModule {}
