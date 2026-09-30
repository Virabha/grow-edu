import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DATABASE_CONNECTION } from '../../database/database.module';
import { AdminRolesService } from './admin-roles.service';
import { CreateAdminRoleDto } from './dto/create-admin-role.dto';
import { UpdateAdminRoleDto } from './dto/update-admin-role.dto';

type RoleRow = {
  organizationId: string;
  roleId: string;
  name: string;
  description: string | null;
  permissions: string[];
  isSystem: boolean;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
};

function roleRow(overrides: Partial<RoleRow> = {}): RoleRow {
  return {
    organizationId: 'org-1',
    roleId: 'role-super',
    name: 'Super admin',
    description: null,
    permissions: ['*'],
    isSystem: true,
    isDeleted: false,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

async function buildService(
  onSelect: (callIndex: number) => unknown,
): Promise<AdminRolesService> {
  let calls = 0;
  const dbMock = {
    select: jest.fn().mockImplementation(() => {
      calls += 1;
      return onSelect(calls);
    }),
  };

  const moduleRef = await Test.createTestingModule({
    providers: [
      AdminRolesService,
      { provide: DATABASE_CONNECTION, useValue: dbMock },
    ],
  }).compile();

  return moduleRef.get(AdminRolesService);
}

describe('AdminRolesService › findAll', () => {
  it('maps roleId onto id and reports the real member count', async () => {
    const rows = [
      roleRow({ roleId: 'role-super', name: 'Super admin' }),
      roleRow({
        roleId: 'role-admin',
        name: 'Admin',
        isSystem: false,
        permissions: ['users:read'],
      }),
    ];

    const service = await buildService((call) => {
      if (call === 1) {
        return {
          from: () => ({
            where: () => ({
              orderBy: () => ({
                limit: () => ({ offset: () => Promise.resolve(rows) }),
              }),
            }),
          }),
        };
      }
      if (call === 2) {
        return {
          from: () => ({ where: () => Promise.resolve([{ count: 2 }]) }),
        };
      }
      return {
        from: () => ({
          where: () => ({
            groupBy: () =>
              Promise.resolve([{ roleId: 'role-super', count: 3 }]),
          }),
        }),
      };
    });

    const result = await service.findAll({ page: 1, limit: 20 });

    expect(result.data).toHaveLength(2);
    expect(result.data[0]).toMatchObject({
      id: 'role-super',
      name: 'Super admin',
      memberCount: 3,
    });
    expect(result.data[1]).toMatchObject({
      id: 'role-admin',
      name: 'Admin',
      memberCount: 0,
    });
    expect(result.pagination).toMatchObject({
      page: 1,
      limit: 20,
      total: 2,
      totalPages: 1,
    });
  });

  it('returns an empty envelope without querying member counts', async () => {
    const select = jest.fn();
    let calls = 0;
    select.mockImplementation(() => {
      calls += 1;
      if (calls === 1) {
        return {
          from: () => ({
            where: () => ({
              orderBy: () => ({
                limit: () => ({ offset: () => Promise.resolve([]) }),
              }),
            }),
          }),
        };
      }
      return { from: () => ({ where: () => Promise.resolve([{ count: 0 }]) }) };
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        AdminRolesService,
        { provide: DATABASE_CONNECTION, useValue: { select } },
      ],
    }).compile();

    const result = await moduleRef.get(AdminRolesService).findAll();

    expect(result.data).toEqual([]);
    expect(result.pagination.total).toBe(0);
    expect(select).toHaveBeenCalledTimes(2);
  });
});

describe('Admin role DTOs under the global ValidationPipe', () => {
  const pipe = new ValidationPipe({
    whitelist: true,
    transform: true,
    forbidNonWhitelisted: true,
    transformOptions: { enableImplicitConversion: true },
  });

  const payload = {
    name: 'Content manager',
    description: 'Courses and media only',
    permissions: ['courses:read', 'courses:write'],
  };

  it('accepts the payload the roles screen now sends', async () => {
    await expect(
      pipe.transform(payload, { type: 'body', metatype: CreateAdminRoleDto }),
    ).resolves.toMatchObject(payload);

    await expect(
      pipe.transform(payload, { type: 'body', metatype: UpdateAdminRoleDto }),
    ).resolves.toMatchObject(payload);
  });

  it('rejects the read-only fields the roles screen used to send (B-008 regression)', async () => {
    await expect(
      pipe.transform(
        { ...payload, isSystem: false, memberCount: 0 },
        { type: 'body', metatype: CreateAdminRoleDto },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    await expect(
      pipe.transform(
        { ...payload, isSystem: false, memberCount: 0 },
        { type: 'body', metatype: UpdateAdminRoleDto },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
