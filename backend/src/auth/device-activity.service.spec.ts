import { Test } from '@nestjs/testing';
import { Logger } from '@nestjs/common';
import { and, eq, isNull } from 'drizzle-orm';

import { DATABASE_CONNECTION } from '../database/database.module';
import * as schema from '../database/schema';
import { DeviceActivityService } from './device-activity.service';

const TOUCH_INTERVAL_MS = 5 * 60_000;

function makeChain() {
  const where = jest.fn().mockResolvedValue([]);
  const set = jest.fn().mockReturnValue({ where });
  const update = jest.fn().mockReturnValue({ set });
  return { db: { update }, update, set, where };
}

async function buildService(db: object): Promise<DeviceActivityService> {
  const moduleRef = await Test.createTestingModule({
    providers: [
      DeviceActivityService,
      { provide: DATABASE_CONNECTION, useValue: db },
    ],
  }).compile();
  return moduleRef.get(DeviceActivityService);
}

describe('DeviceActivityService', () => {
  const T0 = 1_000_000;
  const DEV = 'device-abc';

  it('first touch issues exactly one update and set receives lastSeenAt equal to new Date(now)', async () => {
    const { db, set, where } = makeChain();
    const svc = await buildService(db);

    svc.touch(DEV, T0);

    expect(db.update).toHaveBeenCalledTimes(1);
    expect(set).toHaveBeenCalledWith({ lastSeenAt: new Date(T0) });
    expect(where).toHaveBeenCalledTimes(1);
  });

  it('second touch 1 ms before TOUCH_INTERVAL_MS is debounced — no further DB call', async () => {
    const { db } = makeChain();
    const svc = await buildService(db);

    svc.touch(DEV, T0);
    svc.touch(DEV, T0 + TOUCH_INTERVAL_MS - 1);

    expect(db.update).toHaveBeenCalledTimes(1);
  });

  it('touch at exactly TOUCH_INTERVAL_MS after first is NOT debounced — issues second DB call', async () => {
    const { db } = makeChain();
    const svc = await buildService(db);

    svc.touch(DEV, T0);
    svc.touch(DEV, T0 + TOUCH_INTERVAL_MS);

    expect(db.update).toHaveBeenCalledTimes(2);
  });

  it('two different device IDs are debounced independently', async () => {
    const { db } = makeChain();
    const svc = await buildService(db);

    svc.touch('dev-1', T0);
    svc.touch('dev-2', T0);
    svc.touch('dev-1', T0 + TOUCH_INTERVAL_MS - 1);
    svc.touch('dev-2', T0 + TOUCH_INTERVAL_MS - 1);

    expect(db.update).toHaveBeenCalledTimes(2);
  });

  it('forget clears the debounce so the very next touch writes again immediately', async () => {
    const { db } = makeChain();
    const svc = await buildService(db);

    svc.touch(DEV, T0);
    svc.forget(DEV);
    svc.touch(DEV, T0);

    expect(db.update).toHaveBeenCalledTimes(2);
  });

  it('where clause restricts to the device AND to non-revoked rows', async () => {
    const { db, where } = makeChain();
    const svc = await buildService(db);

    svc.touch(DEV, T0);

    expect(where).toHaveBeenCalledTimes(1);
    const actual: unknown = where.mock.calls[0][0];
    expect(actual).toEqual(
      and(
        eq(schema.userDevices.deviceId, DEV),
        isNull(schema.userDevices.revokedAt),
      ),
    );
  });

  describe('when the DB promise rejects', () => {
    let warnSpy: jest.SpyInstance;

    beforeEach(() => {
      warnSpy = jest
        .spyOn(Logger.prototype, 'warn')
        .mockImplementation(() => undefined);
    });

    afterEach(() => {
      warnSpy.mockRestore();
    });

    it('touch does not throw, logs a warning containing device ID and error message, and produces no unhandled rejection', async () => {
      const { db, where } = makeChain();
      const svc = await buildService(db);
      const err = new Error('connection refused');
      where.mockRejectedValue(err);

      expect(() => svc.touch(DEV, T0)).not.toThrow();

      await new Promise<void>((resolve) => setTimeout(resolve, 0));

      expect(warnSpy).toHaveBeenCalledTimes(1);
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining(DEV),
      );
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining(err.message),
      );
    });
  });

  it('prune drops stale entries — re-touching pruned devices writes to DB again', async () => {
    const { db } = makeChain();
    const svc = await buildService(db);

    for (let i = 0; i < 5; i++) {
      svc.touch(`dev-${i}`, T0);
    }
    expect(db.update).toHaveBeenCalledTimes(5);

    svc.touch('dev-trigger', T0 + TOUCH_INTERVAL_MS + 1);

    for (let i = 0; i < 5; i++) {
      svc.touch(`dev-${i}`, T0 + TOUCH_INTERVAL_MS + 1);
    }

    expect(db.update).toHaveBeenCalledTimes(11);
  });
});
