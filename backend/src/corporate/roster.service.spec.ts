import { Test } from '@nestjs/testing';

import { AuditLogService } from '../audit/audit-log.service';
import { CLOCK } from '../common/clock';
import { DATABASE_CONNECTION } from '../database/database.module';
import { JOB_QUEUE, JobHandler } from '../jobs/job-queue';
import { FakeTx, Plan } from './fake-tx';
import { RosterService } from './roster.service';
import { SeatsService } from './seats.service';

const NOW = new Date('2026-06-01T00:00:00.000Z');
const ENDS_AT = new Date('2027-01-01T00:00:00.000Z');
const PRIOR_ENDS_AT = new Date('2026-12-01T00:00:00.000Z');

type BulkPayload = {
  uploadId: string;
  contractId: string;
  actorId: string;
  rows: { email?: string; firstName?: string; lastName?: string }[];
};

function bulkPlan(overrides: Partial<Plan> = {}): Plan {
  return {
    'select:users': [
      [
        { userId: 'u-1', email: 'one@example.com' },
        { userId: 'u-2', email: 'two@example.com' },
      ],
    ],
    'execute:raw': [[{ contract_id: 'c-a' }]],
    'select:corporate_contracts': [
      [
        {
          contractId: 'c-a',
          seatCount: 10,
          status: 'ACTIVE',
          endsAt: ENDS_AT,
        },
      ],
    ],
    'select:corporate_seats': [[], [{ claimed: 0 }]],
    'select:corporate_contract_batches': [[{ batchId: 'b-1' }]],
    'select:batch_enrollments': [
      [
        {
          userId: 'u-1',
          batchId: 'b-1',
          status: 'ACTIVE',
          source: 'ADMIN_GRANT',
          accessEndsAt: PRIOR_ENDS_AT,
        },
      ],
    ],
    'select:corporate_seat_batch_grants': [[{ userId: 'u-2', batchId: 'b-1' }]],
    ...overrides,
  };
}

async function runBulkUpload(plan: Plan) {
  const tx = new FakeTx(plan);
  const audit = { record: jest.fn().mockResolvedValue(undefined) };
  let handler: JobHandler<BulkPayload> | undefined;

  const jobs = {
    register: (_name: string, registered: JobHandler<BulkPayload>) => {
      handler = registered;
    },
    enqueue: jest.fn().mockResolvedValue(undefined),
    repeat: jest.fn().mockResolvedValue(undefined),
  };

  const moduleRef = await Test.createTestingModule({
    providers: [
      RosterService,
      { provide: DATABASE_CONNECTION, useValue: tx },
      {
        provide: CLOCK,
        useValue: { now: () => NOW, epochMillis: () => NOW.getTime() },
      },
      { provide: JOB_QUEUE, useValue: jobs },
      { provide: AuditLogService, useValue: audit },
      { provide: SeatsService, useValue: {} },
    ],
  }).compile();

  const service = moduleRef.get(RosterService);
  service.onModuleInit();

  await (handler as JobHandler<BulkPayload>)({
    uploadId: 'up-1',
    contractId: 'c-a',
    actorId: 'admin-1',
    rows: [{ email: 'one@example.com' }, { email: 'two@example.com' }],
  });

  return { tx, audit };
}

function grantValues(tx: FakeTx) {
  const insert = tx.calls.find(
    (c) => c.op === 'insert' && c.table === 'corporate_seat_batch_grants',
  );
  return insert?.values ?? [];
}

function rowResults(tx: FakeTx) {
  const update = tx.calls.find(
    (c) => c.op === 'update' && c.table === 'corporate_roster_uploads',
  );
  return update?.set?.rowResults as { row: number; status: string }[];
}

describe('RosterService › bulk upload grants', () => {
  it('records a grant row for every bulk-added seat', async () => {
    const { tx } = await runBulkUpload(bulkPlan());

    expect(grantValues(tx)).toHaveLength(2);
  });

  it('captures the prior admin grant for one user and no baseline for another, in one call', async () => {
    const { tx } = await runBulkUpload(bulkPlan());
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
  });

  it('still upserts the enrolments it always did', async () => {
    const { tx } = await runBulkUpload(bulkPlan());
    const insert = tx.calls.find(
      (c) => c.op === 'insert' && c.table === 'batch_enrollments',
    );

    expect(insert?.values).toEqual([
      {
        batchId: 'b-1',
        userId: 'u-1',
        status: 'ACTIVE',
        source: 'CORPORATE_SEAT',
        accessEndsAt: ENDS_AT,
      },
      {
        batchId: 'b-1',
        userId: 'u-2',
        status: 'ACTIVE',
        source: 'CORPORATE_SEAT',
        accessEndsAt: ENDS_AT,
      },
    ]);
  });

  it('leaves the per-row results and the audit record unchanged', async () => {
    const { tx, audit } = await runBulkUpload(bulkPlan());

    expect(rowResults(tx)).toEqual([
      { row: 0, email: 'one@example.com', status: 'ADDED' },
      { row: 1, email: 'two@example.com', status: 'ADDED' },
    ]);

    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'corporate.roster.bulk-add',
        targetType: 'corporate_seat',
        targetId: 'c-a',
        after: { actorId: 'admin-1', count: 2 },
      }),
    );

    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'corporate.roster.bulk-upload',
        after: expect.objectContaining({
          uploadId: 'up-1',
          actorId: 'admin-1',
          added: 2,
          existing: 0,
          invalid: 0,
          poolExhausted: 0,
        }),
      }),
    );
  });

  it('writes no grants when the contract maps no batches', async () => {
    const { tx } = await runBulkUpload(
      bulkPlan({ 'select:corporate_contract_batches': [[]] }),
    );

    expect(grantValues(tx)).toHaveLength(0);
    expect(
      tx.calls.some(
        (c) => c.op === 'insert' && c.table === 'batch_enrollments',
      ),
    ).toBe(false);
  });
});
