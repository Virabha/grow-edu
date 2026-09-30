import { BadRequestException } from '@nestjs/common';

import { SettingsService } from './settings.service';
import { SETTINGS_CACHE_PREFIX } from './settings.cache';
import type { CacheService } from '../cache/cache.service';
import type { CmsService } from '../cms/cms.service';
import type { RevalidationService } from '../site-config/revalidation.service';
import type { FieldValue } from './settings.types';

function harness() {
  const stored = new Map<string, Record<string, unknown>>();
  const deleted: string[] = [];
  const revalidated: string[] = [];

  const cms = {
    getSiteSetting: jest.fn(
      async (key: string) => stored.get(key) ?? null,
    ),
    upsertSiteSetting: jest.fn(
      async ({ key, value }: { key: string; value: Record<string, unknown> }) => {
        stored.set(key, value);
      },
    ),
  } as unknown as CmsService;

  const cache = {
    getOrSet: jest.fn(
      async <T>(_key: string, _ttl: number, load: () => Promise<T>) => load(),
    ),
    del: jest.fn(async (key: string) => {
      deleted.push(key);
    }),
  } as unknown as CacheService;

  const revalidation = {
    trigger: jest.fn((tag: string) => {
      revalidated.push(tag);
    }),
  } as unknown as RevalidationService;

  return {
    service: new SettingsService(cms, revalidation, cache),
    stored,
    deleted,
    revalidated,
  };
}

async function expectRejection(
  promise: Promise<unknown>,
  message: string,
): Promise<void> {
  await expect(promise).rejects.toThrow(BadRequestException);
  await expect(promise).rejects.toThrow(message);
}

describe('SettingsService numeric bounds', () => {
  it('rejects a platform commission above 100', async () => {
    const { service } = harness();
    await expectRejection(
      service.putGroup('commission', { platformRate: 150 }),
      'Platform Commission (%) must be between 0 and 100',
    );
  });

  it('rejects a negative platform commission', async () => {
    const { service } = harness();
    await expectRejection(
      service.putGroup('commission', { platformRate: -1 }),
      'Platform Commission (%) must be between 0 and 100',
    );
  });

  it('rejects a commission sent as an out-of-range numeric string', async () => {
    const { service } = harness();
    await expectRejection(
      service.putGroup('commission', {
        platformRate: '150' as unknown as FieldValue,
      }),
      'Platform Commission (%) must be between 0 and 100',
    );
  });

  it('rejects a non-numeric commission', async () => {
    const { service } = harness();
    await expectRejection(
      service.putGroup('commission', { platformRate: 'lots' }),
      'Platform Commission (%) must be a number',
    );
  });

  it('rejects a blank value for a required number', async () => {
    const { service } = harness();
    await expectRejection(
      service.putGroup('commission', { platformRate: '' }),
      'Platform Commission (%) is required',
    );
  });

  it('rejects a negative minimum payout', async () => {
    const { service } = harness();
    await expectRejection(
      service.putGroup('commission', { minimumPayout: -5 }),
      'Minimum Payout Amount must be 0 or more',
    );
  });

  it('accepts 0 and 100 at the boundaries and coerces numeric strings', async () => {
    const { service, stored } = harness();
    await service.putGroup('commission', {
      platformRate: '0' as unknown as FieldValue,
      instructorRate: 100,
    });
    expect(stored.get('settings:commission')).toMatchObject({
      platformRate: 0,
      instructorRate: 100,
    });
  });

  it('clamps every lesson-completion percentage', async () => {
    const { service } = harness();
    for (const key of [
      'videoWatchedPercent',
      'audioListenedPercent',
      'documentPagesPercent',
      'richBlocksPercent',
    ]) {
      await expectRejection(
        service.putGroup('completion', { [key]: 101 }),
        'must be between 0 and 100',
      );
      await expectRejection(
        service.putGroup('completion', { [key]: -1 }),
        'must be between 0 and 100',
      );
    }
  });

  it('requires live-session attendance seconds to be zero or more', async () => {
    const { service } = harness();
    await expectRejection(
      service.putGroup('completion', {
        liveSessionMinAttendanceSeconds: -1,
      }),
      'Live Session Attendance (seconds) must be between 0 and 86400',
    );
  });

  it('rejects a fractional value for a whole-number field', async () => {
    const { service } = harness();
    await expectRejection(
      service.putGroup('completion', { videoWatchedPercent: 90.5 }),
      'Video Watched (%) must be a whole number',
    );
  });

  it('rejects a negative reminder lead time', async () => {
    const { service } = harness();
    await expectRejection(
      service.putGroup('liveSession', { reminderLeadMinutes: -10 }),
      'Reminder Lead Time (minutes) must be between 0 and 1440',
    );
  });

  it('rejects NaN and Infinity', async () => {
    const { service } = harness();
    await expectRejection(
      service.putGroup('commission', { platformRate: Number.NaN }),
      'Platform Commission (%) must be a number',
    );
    await expectRejection(
      service.putGroup('commission', { platformRate: Number.POSITIVE_INFINITY }),
      'Platform Commission (%) must be a number',
    );
  });
});

describe('SettingsService string handling', () => {
  it('trims text values before storing them', async () => {
    const { service, stored } = harness();
    await service.putGroup('general', { siteName: '  grotutor  ' });
    expect(stored.get('settings:general')).toMatchObject({
      siteName: 'grotutor',
    });
  });

  it('accepts a colour with surrounding whitespace', async () => {
    const { service, stored } = harness();
    await service.putGroup('theme-colour', { primary: ' #a1b2c3 ' });
    expect(stored.get('settings:theme-colour')).toMatchObject({
      primary: '#a1b2c3',
    });
  });

  it('still rejects a malformed colour', async () => {
    const { service } = harness();
    await expectRejection(
      service.putGroup('theme-colour', { primary: 'red' }),
      'Primary Colour must be a valid 6-digit hex colour',
    );
  });
});

describe('SettingsService cache invalidation', () => {
  it('drops the cached group and revalidates the site config on write', async () => {
    const { service, deleted, revalidated } = harness();
    await service.putGroup('commission', { platformRate: 25 });
    expect(deleted).toContain(`${SETTINGS_CACHE_PREFIX}commission`);
    expect(revalidated.length).toBeGreaterThan(0);
  });
});
