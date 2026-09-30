import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { CLOCK } from '../common/clock';
import { DATABASE_CONNECTION } from '../database/database.module';
import { columnsIn, FakeTx, Plan } from './fake-tx';
import { grantContractBatches } from './seat-grants';
import { SeatsService } from './seats.service';

const NOW = new Date('2026-06-01T00:00:00.000Z');

async function buildService(tx: FakeTx) {
  const db = {
    transaction: (callback: (t: FakeTx) => unknown) => callback(tx),
  };
  const moduleRef = await Test.createTestingModule({
    providers: [
      SeatsService,
      { provide: DATABASE_CONNECTION, useValue: db },
      {
        provide: CLOCK,
        useValue: { now: () => NOW, epochMillis: () => NOW.getTime() },
      },
    ],
  }).compile();
  return moduleRef.get(SeatsService);
}

function enrollmentUpdates(tx: FakeTx) {
  return tx.calls.filter(
    (c) => c.op === 'update' && c.table === 'batch_enrollments',
  );
}

function releasePlan(overrides: Partial<Plan> = {}): Plan {
  return {
    'update:corporate_seats': [[{ seatId: 'seat-1' }]],
    'select:corporate_contract_batches': [[{ batchId: 'b-1' }]],
    'update:corporate_seat_batch_grants': [[{ batchId: 'b-1' }]],
    'select:corporate_seat_batch_grants': [[], []],
    ...overrides,
  };
}

describe('SeatsService › release', () => {
  it('revokes only the releasing contract’s grants', async () => {
    const tx = new FakeTx(releasePlan());
    const service = await buildService(tx);

    await service.release('c-a', 'u-1', 'admin-1');

    const grantUpdate = tx.calls.find(
      (c) => c.op === 'update' && c.table === 'corporate_seat_batch_grants',
    );
    expect(grantUpdate).toBeDefined();
    expect(grantUpdate?.set).toEqual({ revokedAt: expect.any(Date) });

    const scoped = columnsIn(grantUpdate?.where);
    expect(scoped.has('contract_id')).toBe(true);
    expect(scoped.has('user_id')).toBe(true);
    expect(scoped.has('revoked_at')).toBe(true);
  });

  it('leaves an enrolment backed by another contract’s live grant alone', async () => {
    const tx = new FakeTx(
      releasePlan({
        'select:corporate_seat_batch_grants': [[{ batchId: 'b-1' }], []],
      }),
    );
    const service = await buildService(tx);

    await service.release('c-a', 'u-1', 'admin-1');

    expect(enrollmentUpdates(tx)).toHaveLength(0);
  });

  it('revokes the enrolment when no live grant remains', async () => {
    const tx = new FakeTx(releasePlan());
    const service = await buildService(tx);

    await service.release('c-a', 'u-1', 'admin-1');

    const updates = enrollmentUpdates(tx);
    expect(updates).toHaveLength(1);
    expect(updates[0].set).toMatchObject({ status: 'REVOKED' });
  });

  it('restores a pre-existing admin-granted enrolment instead of revoking it', async () => {
    const priorEndsAt = new Date('2027-01-01T00:00:00.000Z');
    const tx = new FakeTx(
      releasePlan({
        'select:corporate_seat_batch_grants': [
          [],
          [
            {
              batchId: 'b-1',
              priorStatus: 'ACTIVE',
              priorSource: 'ADMIN_GRANT',
              priorAccessEndsAt: priorEndsAt,
            },
          ],
        ],
      }),
    );
    const service = await buildService(tx);

    await service.release('c-a', 'u-1', 'admin-1');

    const updates = enrollmentUpdates(tx);
    expect(updates).toHaveLength(1);
    expect(updates[0].set).toMatchObject({
      status: 'ACTIVE',
      source: 'ADMIN_GRANT',
      accessEndsAt: priorEndsAt,
    });
  });

  it('picks the most recent baseline when a batch was covered more than once', async () => {
    const tx = new FakeTx(
      releasePlan({
        'select:corporate_seat_batch_grants': [
          [],
          [
            {
              batchId: 'b-1',
              priorStatus: 'ACTIVE',
              priorSource: 'FREE',
              priorAccessEndsAt: null,
            },
            {
              batchId: 'b-1',
              priorStatus: null,
              priorSource: null,
              priorAccessEndsAt: null,
            },
          ],
        ],
      }),
    );
    const service = await buildService(tx);

    await service.release('c-a', 'u-1', 'admin-1');

    expect(enrollmentUpdates(tx)[0].set).toMatchObject({ source: 'FREE' });
  });

  it('never touches a paid enrolment', async () => {
    const tx = new FakeTx(releasePlan());
    const service = await buildService(tx);

    await service.release('c-a', 'u-1', 'admin-1');

    for (const update of enrollmentUpdates(tx)) {
      expect(columnsIn(update.where).has('payment_id')).toBe(true);
    }
  });

  it('keeps the paid-enrolment guard on the restore path too', async () => {
    const tx = new FakeTx(
      releasePlan({
        'select:corporate_seat_batch_grants': [
          [],
          [
            {
              batchId: 'b-1',
              priorStatus: 'ACTIVE',
              priorSource: 'ADMIN_GRANT',
              priorAccessEndsAt: null,
            },
          ],
        ],
      }),
    );
    const service = await buildService(tx);

    await service.release('c-a', 'u-1', 'admin-1');

    const updates = enrollmentUpdates(tx);
    expect(updates).toHaveLength(1);
    expect(columnsIn(updates[0].where).has('payment_id')).toBe(true);
  });

  it('is idempotent: a second release finds no seat and touches no enrolment', async () => {
    const tx = new FakeTx(
      releasePlan({
        'update:corporate_seats': [[{ seatId: 'seat-1' }], []],
      }),
    );
    const service = await buildService(tx);

    await service.release('c-a', 'u-1', 'admin-1');
    const afterFirst = enrollmentUpdates(tx).length;

    await expect(service.release('c-a', 'u-1', 'admin-1')).rejects.toThrow(
      NotFoundException,
    );

    expect(enrollmentUpdates(tx)).toHaveLength(afterFirst);
  });

  it('falls back to the contract batches when the seat predates the grant ledger', async () => {
    const tx = new FakeTx(
      releasePlan({ 'update:corporate_seat_batch_grants': [[]] }),
    );
    const service = await buildService(tx);

    await service.release('c-a', 'u-1', 'admin-1');

    const updates = enrollmentUpdates(tx);
    expect(updates).toHaveLength(1);
    expect(updates[0].set).toMatchObject({ status: 'REVOKED' });
  });
});

function claimPlan(overrides: Partial<Plan> = {}): Plan {
  return {
    'execute:raw': [[{ contract_id: 'c-a' }]],
    'select:corporate_contracts': [
      [
        {
          contractId: 'c-a',
          seatCount: 10,
          status: 'ACTIVE',
          endsAt: new Date('2027-01-01T00:00:00.000Z'),
        },
      ],
    ],
    'select:corporate_seats': [[], [{ claimed: 0 }]],
    'insert:corporate_seats': [[{ seatId: 'seat-1', claimedAt: NOW }]],
    'select:corporate_contract_batches': [[{ batchId: 'b-1' }]],
    'select:batch_enrollments': [[]],
    'select:corporate_seat_batch_grants': [[]],
    ...overrides,
  };
}

describe('SeatsService › enrolIntoContractBatches', () => {
  it('writes a grant row per contract batch and captures the prior enrolment state', async () => {
    const priorEndsAt = new Date('2026-12-01T00:00:00.000Z');
    const tx = new FakeTx(
      claimPlan({
        'select:batch_enrollments': [
          [
            {
              userId: 'u-1',
              batchId: 'b-1',
              status: 'ACTIVE',
              source: 'ADMIN_GRANT',
              accessEndsAt: priorEndsAt,
            },
          ],
        ],
      }),
    );
    const service = await buildService(tx);

    await service.claimSeatDirectly('c-a', 'u-1');

    const grantInsert = tx.calls.find(
      (c) => c.op === 'insert' && c.table === 'corporate_seat_batch_grants',
    );
    expect(grantInsert?.values).toEqual([
      {
        contractId: 'c-a',
        batchId: 'b-1',
        userId: 'u-1',
        isBaseline: true,
        priorStatus: 'ACTIVE',
        priorSource: 'ADMIN_GRANT',
        priorAccessEndsAt: priorEndsAt,
        grantedAt: expect.any(Date),
      },
    ]);
  });

  it('records no baseline when another contract already covers the batch', async () => {
    const tx = new FakeTx(
      claimPlan({
        'select:batch_enrollments': [
          [
            {
              userId: 'u-1',
              batchId: 'b-1',
              status: 'ACTIVE',
              source: 'CORPORATE_SEAT',
              accessEndsAt: null,
            },
          ],
        ],
        'select:corporate_seat_batch_grants': [
          [{ userId: 'u-1', batchId: 'b-1' }],
        ],
      }),
    );
    const service = await buildService(tx);

    await service.claimSeatDirectly('c-a', 'u-1');

    const grantInsert = tx.calls.find(
      (c) => c.op === 'insert' && c.table === 'corporate_seat_batch_grants',
    );
    expect(grantInsert?.values?.[0]).toMatchObject({
      isBaseline: false,
      priorStatus: null,
      priorSource: null,
      priorAccessEndsAt: null,
    });
  });

  it('records a baseline with no prior state when the learner was not enrolled', async () => {
    const tx = new FakeTx(claimPlan());
    const service = await buildService(tx);

    await service.claimSeatDirectly('c-a', 'u-1');

    const grantInsert = tx.calls.find(
      (c) => c.op === 'insert' && c.table === 'corporate_seat_batch_grants',
    );
    expect(grantInsert?.values?.[0]).toMatchObject({
      isBaseline: true,
      priorSource: null,
    });
  });
});

describe('grantContractBatches › bulk', () => {
  const ACCESS_ENDS_AT = new Date('2027-01-01T00:00:00.000Z');
  const PRIOR_ENDS_AT = new Date('2026-12-01T00:00:00.000Z');

  function bulkTx() {
    return new FakeTx({
      'select:batch_enrollments': [
        [
          {
            userId: 'u-1',
            batchId: 'b-1',
            status: 'ACTIVE',
            source: 'ADMIN_GRANT',
            accessEndsAt: PRIOR_ENDS_AT,
          },
          {
            userId: 'u-2',
            batchId: 'b-1',
            status: 'ACTIVE',
            source: 'CORPORATE_SEAT',
            accessEndsAt: ACCESS_ENDS_AT,
          },
        ],
      ],
      'select:corporate_seat_batch_grants': [
        [{ userId: 'u-2', batchId: 'b-1' }],
      ],
    });
  }

  function grantValues(tx: FakeTx) {
    const insert = tx.calls.find(
      (c) => c.op === 'insert' && c.table === 'corporate_seat_batch_grants',
    );
    return insert?.values ?? [];
  }

  it('captures prior state per user in a single multi-user call', async () => {
    const tx = bulkTx();

    await grantContractBatches(tx as never, {
      contractId: 'c-a',
      batchIds: ['b-1'],
      userIds: ['u-1', 'u-2', 'u-3'],
      accessEndsAt: ACCESS_ENDS_AT,
    });

    const values = grantValues(tx);

    expect(values).toContainEqual({
      contractId: 'c-a',
      batchId: 'b-1',
      userId: 'u-1',
      isBaseline: true,
      priorStatus: 'ACTIVE',
      priorSource: 'ADMIN_GRANT',
      priorAccessEndsAt: PRIOR_ENDS_AT,
      grantedAt: expect.any(Date),
    });

    expect(values).toContainEqual({
      contractId: 'c-a',
      batchId: 'b-1',
      userId: 'u-2',
      isBaseline: false,
      priorStatus: null,
      priorSource: null,
      priorAccessEndsAt: null,
      grantedAt: expect.any(Date),
    });

    expect(values).toContainEqual({
      contractId: 'c-a',
      batchId: 'b-1',
      userId: 'u-3',
      isBaseline: true,
      priorStatus: null,
      priorSource: null,
      priorAccessEndsAt: null,
      grantedAt: expect.any(Date),
    });
  });

  it('writes a grant row for every user and batch pair', async () => {
    const tx = new FakeTx({});

    await grantContractBatches(tx as never, {
      contractId: 'c-a',
      batchIds: ['b-1', 'b-2'],
      userIds: ['u-1', 'u-2', 'u-3'],
      accessEndsAt: ACCESS_ENDS_AT,
    });

    expect(grantValues(tx)).toHaveLength(6);
  });

  it('keeps the query count flat as the user list grows', async () => {
    const small = new FakeTx({});
    const large = new FakeTx({});

    await grantContractBatches(small as never, {
      contractId: 'c-a',
      batchIds: ['b-1'],
      userIds: ['u-1'],
      accessEndsAt: ACCESS_ENDS_AT,
    });
    await grantContractBatches(large as never, {
      contractId: 'c-a',
      batchIds: ['b-1'],
      userIds: Array.from({ length: 50 }, (_, i) => `u-${i}`),
      accessEndsAt: ACCESS_ENDS_AT,
    });

    expect(large.calls).toHaveLength(small.calls.length);
    expect(small.calls).toHaveLength(4);
  });

  it('upserts one enrolment row per user and batch pair', async () => {
    const tx = bulkTx();

    await grantContractBatches(tx as never, {
      contractId: 'c-a',
      batchIds: ['b-1'],
      userIds: ['u-1', 'u-2'],
      accessEndsAt: ACCESS_ENDS_AT,
    });

    const insert = tx.calls.find(
      (c) => c.op === 'insert' && c.table === 'batch_enrollments',
    );
    expect(insert?.values).toEqual([
      {
        batchId: 'b-1',
        userId: 'u-1',
        status: 'ACTIVE',
        source: 'CORPORATE_SEAT',
        accessEndsAt: ACCESS_ENDS_AT,
      },
      {
        batchId: 'b-1',
        userId: 'u-2',
        status: 'ACTIVE',
        source: 'CORPORATE_SEAT',
        accessEndsAt: ACCESS_ENDS_AT,
      },
    ]);
  });

  it('writes nothing when there are no batches or no users', async () => {
    const noBatches = new FakeTx({});
    const noUsers = new FakeTx({});

    await grantContractBatches(noBatches as never, {
      contractId: 'c-a',
      batchIds: [],
      userIds: ['u-1'],
      accessEndsAt: ACCESS_ENDS_AT,
    });
    await grantContractBatches(noUsers as never, {
      contractId: 'c-a',
      batchIds: ['b-1'],
      userIds: [],
      accessEndsAt: ACCESS_ENDS_AT,
    });

    expect(noBatches.calls).toHaveLength(0);
    expect(noUsers.calls).toHaveLength(0);
  });
});
