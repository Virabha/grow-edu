import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getTableName } from 'drizzle-orm';

import { CLOCK } from '../common/clock';
import { DATABASE_CONNECTION } from '../database/database.module';
import { SeatsService } from './seats.service';

type Capture = {
  table: string;
  op: 'select' | 'update' | 'insert' | 'delete';
  set?: Record<string, unknown>;
  values?: Record<string, unknown>[];
  where?: unknown;
};

type Plan = Record<string, unknown[][]>;

function columnsIn(node: unknown, found: Set<string> = new Set()): Set<string> {
  if (!node || typeof node !== 'object') return found;
  const candidate = node as Record<string, unknown>;
  if (typeof candidate.name === 'string' && candidate.table) {
    found.add(candidate.name);
  }
  const chunks = candidate.queryChunks;
  if (Array.isArray(chunks)) {
    for (const chunk of chunks) columnsIn(chunk, found);
  }
  if (Array.isArray(node)) {
    for (const item of node) columnsIn(item, found);
  }
  return found;
}

class FakeTx {
  readonly calls: Capture[] = [];

  private readonly queues = new Map<string, unknown[][]>();

  constructor(plan: Plan) {
    for (const [key, value] of Object.entries(plan)) {
      this.queues.set(key, value.map((rows) => [...rows]));
    }
  }

  private take(op: string, table: string): unknown[] {
    const queue = this.queues.get(`${op}:${table}`);
    if (!queue || queue.length === 0) return [];
    return queue.shift() as unknown[];
  }

  private thenable(resolve: () => unknown[]) {
    const chain: Record<string, unknown> = {};
    const settle = () => Promise.resolve(resolve());
    chain.then = (onOk: unknown, onErr: unknown) =>
      settle().then(onOk as never, onErr as never);
    return chain;
  }

  execute(): Promise<unknown[]> {
    return Promise.resolve(this.take('execute', 'raw'));
  }

  select() {
    const outer = this;
    return {
      from(table: unknown) {
        const capture: Capture = { table: getTableName(table as never), op: 'select' };
        outer.calls.push(capture);
        const resolve = () => outer.take('select', capture.table);
        const chain = outer.thenable(resolve) as Record<string, unknown>;
        chain.where = (predicate: unknown) => {
          capture.where = predicate;
          return chain;
        };
        chain.orderBy = () => Promise.resolve(resolve());
        chain.limit = () => Promise.resolve(resolve());
        return chain as never;
      },
    } as never;
  }

  update(table: unknown) {
    const capture: Capture = { table: getTableName(table as never), op: 'update' };
    this.calls.push(capture);
    const resolve = () => this.take('update', capture.table);
    const chain = this.thenable(() => []) as Record<string, unknown>;
    chain.set = (values: Record<string, unknown>) => {
      capture.set = values;
      return chain;
    };
    chain.where = (predicate: unknown) => {
      capture.where = predicate;
      return chain;
    };
    chain.returning = () => Promise.resolve(resolve());
    return chain as never;
  }

  insert(table: unknown) {
    const capture: Capture = { table: getTableName(table as never), op: 'insert' };
    this.calls.push(capture);
    const resolve = () => this.take('insert', capture.table);
    const outer = this;
    return {
      values(values: Record<string, unknown>[]) {
        capture.values = values;
        const chain = outer.thenable(() => []) as Record<string, unknown>;
        chain.returning = () => Promise.resolve(resolve());
        chain.onConflictDoNothing = () => chain;
        chain.onConflictDoUpdate = () => chain;
        return chain as never;
      },
    } as never;
  }

  delete(table: unknown) {
    const capture: Capture = { table: getTableName(table as never), op: 'delete' };
    this.calls.push(capture);
    const chain = this.thenable(() => []) as Record<string, unknown>;
    chain.where = (predicate: unknown) => {
      capture.where = predicate;
      return chain;
    };
    return chain as never;
  }
}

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
              batchId: 'b-1',
              status: 'ACTIVE',
              source: 'CORPORATE_SEAT',
              accessEndsAt: null,
            },
          ],
        ],
        'select:corporate_seat_batch_grants': [[{ batchId: 'b-1' }]],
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
