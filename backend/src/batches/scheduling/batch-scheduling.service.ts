import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import { AuditLogService } from "../../audit/audit-log.service";
import { CLOCK, Clock } from "../../common/clock";
import { MEETING_PROVIDER, type MeetingProvider } from "./meeting-provider";
import {
  JitsiMeetingProvider,
  type JitsiClientConfig,
} from "./jitsi-meeting.provider";
import { JibriWorkerService } from "./jibri-worker.service";
import { RecordingConsentService } from "./recording-consent.service";
import { DATABASE_CONNECTION } from "../../database/database.module";
import * as schema from "../../database/schema";
import { batchAttendance, batchSessions, users } from "../../database/schema";
import { CdnService } from "../../cdn/cdn.service";
import { NotificationsService } from "../../notifications/notifications.service";
import {
  BatchAccessService,
  SignedInViewer,
  Viewer,
} from "../access/batch-access.service";
import { BatchMediaService } from "../batch-media.service";
import {
  CorrectAttendanceDto,
  RecordAttendanceDto,
} from "../dto/batch-attendance.dto";
import {
  CreateBatchSessionDto,
  UpdateBatchSessionDto,
} from "../dto/batch-session.dto";

@Injectable()
export class BatchSchedulingService {
  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
    private readonly access: BatchAccessService,
    private readonly media: BatchMediaService,
    private readonly cdn: CdnService,
    private readonly notifications: NotificationsService,
    private readonly auditLog: AuditLogService,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(MEETING_PROVIDER) private readonly meetings: MeetingProvider,
    private readonly jitsi: JitsiMeetingProvider,
    private readonly recorders: JibriWorkerService,
    private readonly consent: RecordingConsentService,
  ) {}

  private readonly logger = new Logger(BatchSchedulingService.name);

  async list(batchId: string, viewer: Viewer, type?: "LIVE" | "RECORDING") {
    await this.access.require(batchId, viewer, "READ");

    const conditions = [
      eq(batchSessions.batchId, batchId),
      eq(batchSessions.isDeleted, false),
    ];
    if (type) conditions.push(eq(batchSessions.type, type));

    const sessions = await this.db
      .select()
      .from(batchSessions)
      .where(and(...conditions))
      .orderBy(
        desc(
          sql`coalesce(${batchSessions.scheduledStartAt}, ${batchSessions.createdAt})`,
        ),
      );

    return sessions.map((s) => ({
      ...s,
      recordingThumbnail: this.media.url(s.recordingThumbnail),
    }));
  }

  async getWithPlayback(batchId: string, sessionId: string, viewer: Viewer) {
    await this.access.require(batchId, viewer, "READ");
    const session = await this.requireSession(batchId, sessionId);

    let playbackUrl: string | null = null;
    if (session.recordingVideoId) {
      try {
        playbackUrl = this.cdn.getSignedEmbedUrl(session.recordingVideoId);
      } catch {
        playbackUrl = null;
      }
    }

    return {
      ...session,
      recordingThumbnail: this.media.url(session.recordingThumbnail),
      playbackUrl,
    };
  }

  async create(
    batchId: string,
    dto: CreateBatchSessionDto,
    actor: { userId: string; role: string },
  ) {
    const batch = await this.access.requireBatch(batchId);
    this.validateSessionShape(dto);

    if (dto.type === "LIVE" && batch.deliveryMode === "RECORDED") {
      throw new BadRequestException(
        "This batch is recorded-only. Change its delivery mode to schedule live classes.",
      );
    }

    if (
      dto.type === "LIVE" &&
      batch.selfHostedMeetings &&
      dto.scheduledStartAt &&
      dto.scheduledEndAt
    ) {
      await this.recorders.assertCapacityFor(
        new Date(dto.scheduledStartAt),
        new Date(dto.scheduledEndAt),
      );
    }

    const [created] = await this.db
      .insert(batchSessions)
      .values({
        batchId,
        subjectId: dto.subjectId,
        teacherId:
          dto.teacherId ??
          (actor.role === "INSTRUCTOR" ? actor.userId : undefined),
        title: dto.title,
        description: dto.description,
        type: dto.type,
        liveProvider: dto.liveProvider,
        joinUrl: dto.joinUrl,
        meetingId: dto.meetingId,
        meetingPasscode: dto.meetingPasscode,
        scheduledStartAt: dto.scheduledStartAt
          ? new Date(dto.scheduledStartAt)
          : null,
        scheduledEndAt: dto.scheduledEndAt
          ? new Date(dto.scheduledEndAt)
          : null,
        status: dto.type === "LIVE" ? "SCHEDULED" : "ENDED",
        recordingVideoId: dto.recordingVideoId,
        recordingDurationSeconds: dto.recordingDurationSeconds,
        recordingThumbnail: dto.recordingThumbnail,
        resources: dto.resources,
      })
      .returning();

    const requestedAutoRecord =
      dto.type === "LIVE" && dto.liveProvider === "JITSI"
        ? true
        : (dto.autoRecord ?? false);
    const provisioned = await this.provisionFor(created, requestedAutoRecord);
    const session = provisioned ?? created;

    const enrolledIds = await this.access.enrolledUserIds(batchId);
    await this.notifications.fanout(
      enrolledIds,
      dto.type === "LIVE"
        ? {
            type: "BATCH_SESSION_SCHEDULED",
            title: `New live class: ${dto.title}`,
            body: dto.scheduledStartAt
              ? `Scheduled for ${new Date(dto.scheduledStartAt).toLocaleString()}`
              : undefined,
            link: `/batches/${batch.slug}?tab=schedule`,
            batchId,
          }
        : {
            type: "BATCH_RESOURCE_ADDED",
            title: `New recording: ${dto.title}`,
            link: `/batches/${batch.slug}?tab=recordings`,
            batchId,
          },
    );

    return session;
  }

  async joinTokenFor(
    batchId: string,
    sessionId: string,
    viewer: SignedInViewer,
  ): Promise<{
    joinUrl: string;
    token: string | null;
    moderator: boolean;
    autoRecord: boolean;
    jitsi: JitsiClientConfig | null;
  }> {
    const { isStaff } = await this.access.require(batchId, viewer, "READ");
    const batch = await this.access.requireBatch(batchId);
    const session = await this.requireSession(batchId, sessionId);

    if (session.status === "CANCELLED") {
      throw new ConflictException({
        code: "LIVE_SESSION_CANCELLED",
        message:
          "This live class has been cancelled and can no longer be joined.",
      });
    }

    if (!session.joinUrl) {
      throw new NotFoundException("This session has no meeting to join yet");
    }

    if (session.liveProvider !== "JITSI") {
      return {
        joinUrl: session.joinUrl,
        token: null,
        moderator: isStaff,
        autoRecord: session.autoRecord,
        jitsi: null,
      };
    }

    await this.consent.requireAcknowledged(
      batchId,
      viewer.userId,
      !isStaff && session.autoRecord && batch.selfHostedMeetings,
    );

    const [profile] = await this.db
      .select({
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
      })
      .from(users)
      .where(eq(users.userId, viewer.userId))
      .limit(1);

    const room = session.externalMeetingRef ?? this.jitsi.roomFor(sessionId);
    const token = await this.jitsi.tokenFor(room, {
      userId: viewer.userId,
      name:
        [profile?.firstName, profile?.lastName].filter(Boolean).join(" ") ||
        "Participant",
      email: profile?.email ?? "",
      moderator: isStaff,
    });

    return {
      joinUrl: session.joinUrl,
      token,
      moderator: isStaff,
      autoRecord: session.autoRecord,
      jitsi: this.jitsi.clientConfigFor(room),
    };
  }

  private async provisionFor(
    session: typeof batchSessions.$inferSelect,
    autoRecord: boolean,
  ): Promise<typeof batchSessions.$inferSelect | null> {
    const provider = session.liveProvider;
    if (session.type !== "LIVE" || provider === null) return null;
    if (session.joinUrl) return null;
    if (!this.meetings.supports(provider)) return null;

    try {
      const meeting = await this.meetings.provision({
        provider,
        batchId: session.batchId,
        sessionId: session.sessionId,
        title: session.title,
        hostUserId: session.teacherId,
        startsAt: session.scheduledStartAt,
        endsAt: session.scheduledEndAt,
        autoRecord,
      });

      const [updated] = await this.db
        .update(batchSessions)
        .set({
          joinUrl: meeting.joinUrl,
          meetingId: meeting.meetingId,
          meetingPasscode: meeting.meetingPasscode,
          externalMeetingRef: meeting.externalRef,
          autoRecord: autoRecord && meeting.autoRecordHonoured,
          updatedAt: this.clock.now(),
        })
        .where(eq(batchSessions.sessionId, session.sessionId))
        .returning();

      return updated;
    } catch (error) {
      this.logger.error(
        `Could not provision a ${session.liveProvider} meeting for session ${session.sessionId}`,
        error,
      );
      return null;
    }
  }

  async update(batchId: string, sessionId: string, dto: UpdateBatchSessionDto) {
    await this.requireSession(batchId, sessionId);
    this.assertSecureJoinUrl(dto.joinUrl);

    const [updated] = await this.db
      .update(batchSessions)
      .set({
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.subjectId !== undefined && { subjectId: dto.subjectId }),
        ...(dto.teacherId !== undefined && { teacherId: dto.teacherId }),
        ...(dto.liveProvider !== undefined && {
          liveProvider: dto.liveProvider,
        }),
        ...(dto.joinUrl !== undefined && { joinUrl: dto.joinUrl }),
        ...(dto.meetingId !== undefined && { meetingId: dto.meetingId }),
        ...(dto.meetingPasscode !== undefined && {
          meetingPasscode: dto.meetingPasscode,
        }),
        ...(dto.scheduledStartAt !== undefined && {
          scheduledStartAt: dto.scheduledStartAt
            ? new Date(dto.scheduledStartAt)
            : null,
        }),
        ...(dto.scheduledEndAt !== undefined && {
          scheduledEndAt: dto.scheduledEndAt
            ? new Date(dto.scheduledEndAt)
            : null,
        }),
        ...(dto.recordingVideoId !== undefined && {
          recordingVideoId: dto.recordingVideoId,
        }),
        ...(dto.recordingDurationSeconds !== undefined && {
          recordingDurationSeconds: dto.recordingDurationSeconds,
        }),
        ...(dto.recordingThumbnail !== undefined && {
          recordingThumbnail: dto.recordingThumbnail,
        }),
        ...(dto.resources !== undefined && { resources: dto.resources }),
        updatedAt: new Date(),
      })
      .where(eq(batchSessions.sessionId, sessionId))
      .returning();
    return updated;
  }

  async remove(batchId: string, sessionId: string) {
    await this.requireSession(batchId, sessionId);
    await this.db
      .update(batchSessions)
      .set({ isDeleted: true, updatedAt: new Date() })
      .where(eq(batchSessions.sessionId, sessionId));
    return { success: true };
  }

  async recordAttendance(
    batchId: string,
    sessionId: string,
    viewer: SignedInViewer,
    dto: RecordAttendanceDto,
  ) {
    await this.access.require(batchId, viewer, "READ");
    const session = await this.requireSession(batchId, sessionId);
    if (session.type !== "LIVE") {
      throw new BadRequestException(
        "Attendance only tracked for live sessions",
      );
    }

    const userId = viewer.userId;
    const [existing] = await this.db
      .select()
      .from(batchAttendance)
      .where(
        and(
          eq(batchAttendance.sessionId, sessionId),
          eq(batchAttendance.userId, userId),
        ),
      )
      .limit(1);

    if (existing) {
      if (
        existing.source !== "INSTRUCTOR_CORRECTION" &&
        dto.durationSeconds !== undefined
      ) {
        await this.db
          .update(batchAttendance)
          .set({ durationSeconds: dto.durationSeconds })
          .where(eq(batchAttendance.attendanceId, existing.attendanceId));
      }
      return { success: true, alreadyRecorded: true };
    }

    await this.db.insert(batchAttendance).values({
      batchId,
      sessionId,
      userId,
      source: "SELF_REPORTED",
      durationSeconds: dto.durationSeconds,
    });
    return { success: true, alreadyRecorded: false };
  }

  async attendanceFor(
    batchId: string,
    userId: string,
  ): Promise<{ liveTotal: number; attended: number; percent: number | null }> {
    const [[{ liveTotal }], [{ attended }]] = await Promise.all([
      this.db
        .select({ liveTotal: sql<number>`count(*)::int` })
        .from(batchSessions)
        .where(
          and(
            eq(batchSessions.batchId, batchId),
            eq(batchSessions.type, "LIVE"),
            eq(batchSessions.isDeleted, false),
          ),
        ),
      this.db
        .select({ attended: sql<number>`count(*)::int` })
        .from(batchAttendance)
        .where(
          and(
            eq(batchAttendance.batchId, batchId),
            eq(batchAttendance.userId, userId),
          ),
        ),
    ]);

    return {
      liveTotal,
      attended,
      percent:
        liveTotal > 0
          ? Number(((attended / liveTotal) * 100).toFixed(1))
          : null,
    };
  }

  async listAttendance(batchId: string, sessionId: string) {
    await this.access.requireBatch(batchId);
    const rows = await this.db
      .select({
        attendance: batchAttendance,
        user: {
          userId: users.userId,
          email: users.email,
          firstName: users.firstName,
          lastName: users.lastName,
          profileImage: users.profileImage,
        },
      })
      .from(batchAttendance)
      .innerJoin(users, eq(batchAttendance.userId, users.userId))
      .where(
        and(
          eq(batchAttendance.batchId, batchId),
          eq(batchAttendance.sessionId, sessionId),
        ),
      )
      .orderBy(asc(batchAttendance.joinedAt));

    return rows.map((r) => ({
      ...r.attendance,
      user: { ...r.user, profileImage: this.media.url(r.user.profileImage) },
    }));
  }

  async correctAttendance(
    batchId: string,
    sessionId: string,
    targetUserId: string,
    actorId: string,
    dto: CorrectAttendanceDto,
  ): Promise<{ success: boolean }> {
    const session = await this.requireSession(batchId, sessionId);
    if (session.type !== "LIVE") {
      throw new BadRequestException(
        "Attendance only tracked for live sessions",
      );
    }

    const now = this.clock.now();
    const [existing] = await this.db
      .select()
      .from(batchAttendance)
      .where(
        and(
          eq(batchAttendance.sessionId, sessionId),
          eq(batchAttendance.userId, targetUserId),
        ),
      )
      .limit(1);

    const markAbsent = dto.present === false;

    if (markAbsent) {
      if (existing) {
        await this.db
          .delete(batchAttendance)
          .where(eq(batchAttendance.attendanceId, existing.attendanceId));
      }
    } else if (existing) {
      await this.db
        .update(batchAttendance)
        .set({
          durationSeconds:
            dto.durationSeconds !== undefined
              ? dto.durationSeconds
              : existing.durationSeconds,
          source: "INSTRUCTOR_CORRECTION",
          correctedBy: actorId,
          correctedAt: now,
        })
        .where(eq(batchAttendance.attendanceId, existing.attendanceId));
    } else {
      await this.db.insert(batchAttendance).values({
        batchId,
        sessionId,
        userId: targetUserId,
        source: "INSTRUCTOR_CORRECTION",
        correctedBy: actorId,
        correctedAt: now,
        durationSeconds: dto.durationSeconds,
        joinedAt: now,
      });
    }

    await this.auditLog.record({
      action: "attendance.corrected",
      targetType: "batchAttendance",
      targetId: sessionId,
      before: { present: existing !== undefined },
      after: {
        targetUserId,
        correctedBy: actorId,
        batchId,
        present: !markAbsent,
      },
    });

    return { success: true };
  }

  async myAttendance(batchId: string, viewer: SignedInViewer) {
    await this.access.require(batchId, viewer, "READ");

    const rows = await this.db
      .select({
        attendance: batchAttendance,
        session: {
          sessionId: batchSessions.sessionId,
          title: batchSessions.title,
          scheduledStartAt: batchSessions.scheduledStartAt,
          scheduledEndAt: batchSessions.scheduledEndAt,
        },
      })
      .from(batchAttendance)
      .innerJoin(
        batchSessions,
        eq(batchAttendance.sessionId, batchSessions.sessionId),
      )
      .where(
        and(
          eq(batchAttendance.batchId, batchId),
          eq(batchAttendance.userId, viewer.userId),
        ),
      )
      .orderBy(asc(batchSessions.scheduledStartAt));

    return rows;
  }

  private validateSessionShape(dto: CreateBatchSessionDto): void {
    if (dto.type === "LIVE") {
      if (!dto.scheduledStartAt || !dto.scheduledEndAt) {
        throw new BadRequestException(
          "LIVE sessions require scheduledStartAt and scheduledEndAt",
        );
      }
      if (new Date(dto.scheduledEndAt) <= new Date(dto.scheduledStartAt)) {
        throw new BadRequestException(
          "scheduledEndAt must be after scheduledStartAt",
        );
      }
      if (!dto.liveProvider) {
        throw new BadRequestException("LIVE sessions require liveProvider");
      }
      this.assertSecureJoinUrl(dto.joinUrl);
      if (dto.liveProvider === "JITSI") {
        this.jitsi.assertConfigured();
      }
      const provisionable =
        dto.liveProvider === "GOOGLE_MEET" ||
        this.meetings.supports(dto.liveProvider);
      if (!provisionable && !dto.joinUrl) {
        throw new BadRequestException(
          "This provider cannot create the meeting for you, so it needs a joinUrl",
        );
      }
    }

    if (dto.type === "RECORDING" && !dto.recordingVideoId) {
      throw new BadRequestException(
        "RECORDING sessions require recordingVideoId (Bunny Stream ID)",
      );
    }
  }

  private assertSecureJoinUrl(joinUrl: string | null | undefined): void {
    if (joinUrl == null || joinUrl.trim() === "") return;

    try {
      const parsed = new URL(joinUrl);
      if (
        parsed.protocol !== "https:" ||
        parsed.username !== "" ||
        parsed.password !== ""
      ) {
        throw new Error("not a safe HTTPS URL");
      }
    } catch {
      throw new BadRequestException(
        "Meeting and stream links must be HTTPS URLs without embedded credentials",
      );
    }
  }

  private async requireSession(batchId: string, sessionId: string) {
    const [session] = await this.db
      .select()
      .from(batchSessions)
      .where(
        and(
          eq(batchSessions.sessionId, sessionId),
          eq(batchSessions.batchId, batchId),
          eq(batchSessions.isDeleted, false),
        ),
      )
      .limit(1);
    if (!session) throw new NotFoundException("Session not found");
    return session;
  }
}
