import { ForbiddenException, Inject, Injectable } from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import { CLOCK, Clock } from "../../common/clock";
import { DATABASE_CONNECTION } from "../../database/database.module";
import * as schema from "../../database/schema";
import { batchRecordingConsents } from "../../database/schema";

export interface RecordingConsentStatus {
  required: boolean;
  acknowledged: boolean;
  acknowledgedAt: Date | null;
}

@Injectable()
export class RecordingConsentService {
  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async statusFor(
    batchId: string,
    userId: string,
    recordingEnabled: boolean,
  ): Promise<RecordingConsentStatus> {
    if (!recordingEnabled) {
      return { required: false, acknowledged: true, acknowledgedAt: null };
    }

    const [existing] = await this.db
      .select()
      .from(batchRecordingConsents)
      .where(
        and(
          eq(batchRecordingConsents.batchId, batchId),
          eq(batchRecordingConsents.userId, userId),
        ),
      )
      .limit(1);

    return {
      required: true,
      acknowledged: Boolean(existing),
      acknowledgedAt: existing?.acknowledgedAt ?? null,
    };
  }

  async acknowledge(
    batchId: string,
    userId: string,
  ): Promise<RecordingConsentStatus> {
    const now = this.clock.now();
    await this.db
      .insert(batchRecordingConsents)
      .values({ batchId, userId, acknowledgedAt: now, createdAt: now })
      .onConflictDoNothing();

    return { required: true, acknowledged: true, acknowledgedAt: now };
  }

  async requireAcknowledged(
    batchId: string,
    userId: string,
    recordingEnabled: boolean,
  ): Promise<void> {
    const status = await this.statusFor(batchId, userId, recordingEnabled);
    if (!status.required || status.acknowledged) return;

    throw new ForbiddenException({
      code: "RECORDING_CONSENT_REQUIRED",
      message:
        "This live class is recorded. Acknowledge the recording notice before joining.",
    });
  }
}
