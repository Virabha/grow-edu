import { Inject, Injectable, Logger } from '@nestjs/common';
import { and, eq, isNull } from 'drizzle-orm';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';

import { DATABASE_CONNECTION } from '../database/database.module';
import * as schema from '../database/schema';

const TOUCH_INTERVAL_MS = 5 * 60_000;

@Injectable()
export class DeviceActivityService {
  private readonly logger = new Logger(DeviceActivityService.name);
  private readonly touchedAt = new Map<string, number>();

  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
  ) {}

  touch(deviceId: string, now: number): void {
    const last = this.touchedAt.get(deviceId);
    if (last !== undefined && now - last < TOUCH_INTERVAL_MS) {
      return;
    }

    this.touchedAt.set(deviceId, now);
    this.prune(now);

    void this.db
      .update(schema.userDevices)
      .set({ lastSeenAt: new Date(now) })
      .where(
        and(
          eq(schema.userDevices.deviceId, deviceId),
          isNull(schema.userDevices.revokedAt),
        ),
      )
      .catch((err: unknown) => {
        this.logger.warn(
          `Could not record activity for device ${deviceId}: ${
            err instanceof Error ? err.message : String(err)
          }`,
        );
      });
  }

  forget(deviceId: string): void {
    this.touchedAt.delete(deviceId);
  }

  private prune(now: number): void {
    for (const [deviceId, at] of this.touchedAt) {
      if (now - at >= TOUCH_INTERVAL_MS) {
        this.touchedAt.delete(deviceId);
      }
    }
  }
}
