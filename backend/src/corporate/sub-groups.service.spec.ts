import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { DATABASE_CONNECTION } from '../database/database.module';
import { AuditLogService } from '../audit/audit-log.service';
import { SubGroupsService } from './sub-groups.service';

const AUDIT_STUB = { record: jest.fn().mockResolvedValue(undefined) };

async function buildService(db: object) {
  const moduleRef = await Test.createTestingModule({
    providers: [
      SubGroupsService,
      { provide: DATABASE_CONNECTION, useValue: db },
      { provide: AuditLogService, useValue: AUDIT_STUB },
    ],
  }).compile();
  return moduleRef.get(SubGroupsService);
}

function selectChain(rows: unknown[]) {
  const tail = {
    limit: jest.fn().mockResolvedValue(rows),
    orderBy: jest.fn().mockResolvedValue(rows),
  };
  return {
    select: jest.fn().mockReturnValue({
      from: jest.fn().mockReturnValue({
        where: jest.fn().mockReturnValue(tail),
        leftJoin: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            groupBy: jest.fn().mockReturnValue({
              orderBy: jest.fn().mockResolvedValue(rows),
            }),
          }),
        }),
        innerJoin: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            orderBy: jest.fn().mockResolvedValue(rows),
          }),
        }),
      }),
    }),
  };
}

describe('SubGroupsService › listMembers', () => {
  it('returns members with user details when the group belongs to the contract', async () => {
    const groupRow = { subGroupId: 'sg-1' };
    const memberRows = [
      {
        userId: 'u-1',
        email: 'alice@example.com',
        firstName: 'Alice',
        lastName: 'Smith',
        addedAt: new Date('2026-01-01'),
      },
    ];

    const db = {
      select: jest.fn()
        .mockReturnValueOnce({
          from: jest.fn().mockReturnValue({
            where: jest.fn().mockReturnValue({
              limit: jest.fn().mockResolvedValue([groupRow]),
            }),
          }),
        })
        .mockReturnValueOnce({
          from: jest.fn().mockReturnValue({
            innerJoin: jest.fn().mockReturnValue({
              where: jest.fn().mockReturnValue({
                orderBy: jest.fn().mockResolvedValue(memberRows),
              }),
            }),
          }),
        }),
    };

    const service = await buildService(db);
    const result = await service.listMembers('sg-1', 'c-1');

    expect(result).toEqual(memberRows);
  });

  it('throws NotFoundException when the sub-group does not belong to the given contract', async () => {
    const db = {
      select: jest.fn().mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            limit: jest.fn().mockResolvedValue([]),
          }),
        }),
      }),
    };

    const service = await buildService(db);

    await expect(service.listMembers('sg-other', 'c-1')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('returns an empty array when the group exists but has no members', async () => {
    const groupRow = { subGroupId: 'sg-empty' };

    const db = {
      select: jest.fn()
        .mockReturnValueOnce({
          from: jest.fn().mockReturnValue({
            where: jest.fn().mockReturnValue({
              limit: jest.fn().mockResolvedValue([groupRow]),
            }),
          }),
        })
        .mockReturnValueOnce({
          from: jest.fn().mockReturnValue({
            innerJoin: jest.fn().mockReturnValue({
              where: jest.fn().mockReturnValue({
                orderBy: jest.fn().mockResolvedValue([]),
              }),
            }),
          }),
        }),
    };

    const service = await buildService(db);
    const result = await service.listMembers('sg-empty', 'c-1');

    expect(result).toEqual([]);
  });
});

describe('SubGroupsService › list › memberCount', () => {
  it('includes memberCount: 0 for a group with no members', async () => {
    const groupWithCount = {
      subGroupId: 'sg-1',
      contractId: 'c-1',
      name: 'Alpha',
      createdBy: 'admin-1',
      createdAt: new Date('2026-01-01'),
      memberCount: 0,
    };

    const db = selectChain([groupWithCount]);

    const service = await buildService(db);
    const result = await service.list('c-1');

    expect(result[0].memberCount).toBe(0);
  });

  it('includes memberCount matching the number of members', async () => {
    const groupWithCount = {
      subGroupId: 'sg-2',
      contractId: 'c-1',
      name: 'Beta',
      createdBy: 'admin-1',
      createdAt: new Date('2026-01-01'),
      memberCount: 3,
    };

    const db = selectChain([groupWithCount]);

    const service = await buildService(db);
    const result = await service.list('c-1');

    expect(result[0].memberCount).toBe(3);
  });

  it('returns multiple groups each with their own memberCount', async () => {
    const groups = [
      { subGroupId: 'sg-1', contractId: 'c-1', name: 'Alpha', createdBy: 'a', createdAt: new Date(), memberCount: 1 },
      { subGroupId: 'sg-2', contractId: 'c-1', name: 'Beta', createdBy: 'a', createdAt: new Date(), memberCount: 0 },
    ];

    const db = selectChain(groups);

    const service = await buildService(db);
    const result = await service.list('c-1');

    expect(result).toHaveLength(2);
    expect(result.find((g) => g.subGroupId === 'sg-1')?.memberCount).toBe(1);
    expect(result.find((g) => g.subGroupId === 'sg-2')?.memberCount).toBe(0);
  });
});
