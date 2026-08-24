import { ForbiddenException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { and, desc, eq, inArray, isNotNull, ne } from "drizzle-orm";
import { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import { CdnService } from "../../cdn/cdn.service";
import { DATABASE_CONNECTION } from "../../database/database.module";
import * as schema from "../../database/schema";
import {
  batchEnrollments,
  batchSessions,
  batches,
} from "../../database/schema";
import { BatchAccessService, SignedInViewer } from "../access/batch-access.service";
import { BatchMediaService } from "../batch-media.service";

export interface ArchivedRecording {
  sessionId: string;
  batchId: string;
  batchTitle: string;
  batchSlug: string;
  title: string;
  scheduledStartAt: Date | null;
  recordingDurationSeconds: number | null;
  recordingThumbnail: string | null;
  isCurrentBatch: boolean;
}

@Injectable()
export class RecordingArchiveService {
  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
    private readonly access: BatchAccessService,
    private readonly media: BatchMediaService,
    private readonly cdn: CdnService,
  ) {}

  async listForBatch(
    batchId: string,
    viewer: SignedInViewer,
  ): Promise<ArchivedRecording[]> {
    await this.access.require(batchId, viewer, "READ");
    const batch = await this.access.requireBatch(batchId);

    const batchIds = await this.familyBatchIds(batch);

    const rows = await this.db
      .select({
        session: batchSessions,
        batchTitle: batches.title,
        batchSlug: batches.slug,
      })
      .from(batchSessions)
      .innerJoin(batches, eq(batches.batchId, batchSessions.batchId))
      .where(
        and(
          inArray(batchSessions.batchId, batchIds),
          eq(batchSessions.isDeleted, false),
          isNotNull(batchSessions.recordingVideoId),
          ne(batchSessions.status, "CANCELLED"),
        ),
      )
      .orderBy(desc(batchSessions.scheduledStartAt));

    return rows.map(({ session, batchTitle, batchSlug }) => ({
      sessionId: session.sessionId,
      batchId: session.batchId ?? "",
      batchTitle,
      batchSlug,
      title: session.title,
      scheduledStartAt: session.scheduledStartAt,
      recordingDurationSeconds: session.recordingDurationSeconds,
      recordingThumbnail: this.media.url(session.recordingThumbnail),
      isCurrentBatch: session.batchId === batchId,
    }));
  }

  async playbackUrlFor(
    sessionId: string,
    viewer: SignedInViewer,
  ): Promise<{ playbackUrl: string; title: string }> {
    const [row] = await this.db
      .select({ session: batchSessions, batch: batches })
      .from(batchSessions)
      .innerJoin(batches, eq(batches.batchId, batchSessions.batchId))
      .where(
        and(
          eq(batchSessions.sessionId, sessionId),
          eq(batchSessions.isDeleted, false),
        ),
      )
      .limit(1);

    if (!row || !row.session.recordingVideoId) {
      throw new NotFoundException("This class has no recording");
    }

    const entitled = await this.isEntitled(row.batch, viewer);
    if (!entitled) {
      throw new ForbiddenException({
        code: "RECORDING_NOT_ENTITLED",
        message:
          "You are not enrolled in this course, so this class recording is not available to you.",
      });
    }

    return {
      playbackUrl: this.cdn.getSignedEmbedUrl(row.session.recordingVideoId),
      title: row.session.title,
    };
  }

  private async isEntitled(
    batch: typeof batches.$inferSelect,
    viewer: SignedInViewer,
  ): Promise<boolean> {
    if (await this.access.isStaff(batch.batchId, viewer)) return true;
    if (await this.access.isEnrolled(batch.batchId, viewer.userId)) return true;
    if (!batch.courseFamilyId) return false;

    const siblings = await this.familyBatchIds(batch);
    if (siblings.length <= 1) return false;

    const [enrolment] = await this.db
      .select({ batchId: batchEnrollments.batchId })
      .from(batchEnrollments)
      .where(
        and(
          eq(batchEnrollments.userId, viewer.userId),
          eq(batchEnrollments.status, "ACTIVE"),
          inArray(batchEnrollments.batchId, siblings),
        ),
      )
      .limit(1);

    return Boolean(enrolment);
  }

  private async familyBatchIds(
    batch: typeof batches.$inferSelect,
  ): Promise<string[]> {
    if (!batch.courseFamilyId) return [batch.batchId];

    const family = await this.db
      .select({ batchId: batches.batchId })
      .from(batches)
      .where(
        and(
          eq(batches.courseFamilyId, batch.courseFamilyId),
          eq(batches.isDeleted, false),
        ),
      );

    const ids = family.map((row) => row.batchId);
    return ids.includes(batch.batchId) ? ids : [...ids, batch.batchId];
  }
}
