import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import * as bcrypt from 'bcrypt';
import { and, asc, eq, inArray, isNull, isNotNull, ne, sql } from 'drizzle-orm';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { DATABASE_CONNECTION } from '../../database/database.module';
import * as schema from '../../database/schema';
import { users, userDevices, adminRoles } from '../../database/schema';
import { AccountSuspensionService } from '../../auth/account-suspension.service';
import { CreateAdminDto } from './dto/create-admin.dto';
import { UpdateAdminDto } from './dto/update-admin.dto';

function generateTemporaryPassword(): string {
  const hex = randomBytes(4).toString('hex');
  return `Admin${hex}@1`;
}

function buildName(firstName: string | null, lastName: string | null, email: string): string {
  const full = [firstName, lastName].filter(Boolean).join(' ').trim();
  return full || email;
}

function splitName(fullName: string): { firstName: string; lastName: string } {
  const idx = fullName.indexOf(' ');
  if (idx === -1) return { firstName: fullName, lastName: '' };
  return { firstName: fullName.slice(0, idx), lastName: fullName.slice(idx + 1) };
}

@Injectable()
export class AdminsService {
  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
    private readonly accountSuspension: AccountSuspensionService,
  ) {}

  async findAll(filters: {
    search?: string;
    isActive?: boolean;
    page?: number;
    limit?: number;
  } = {}) {
    const limit = Math.min(filters.limit ?? 20, 100);
    const page = Math.max(filters.page ?? 1, 1);
    const offset = (page - 1) * limit;

    const roleFilter = eq(users.role, 'PLATFORM_ADMIN');

    const activeFilter =
      filters.isActive === true
        ? isNull(users.suspendedAt)
        : filters.isActive === false
          ? isNotNull(users.suspendedAt)
          : undefined;

    const searchFilter = filters.search
      ? sql`(
          ${users.email} ilike ${'%' + filters.search + '%'}
          or ${users.firstName} ilike ${'%' + filters.search + '%'}
          or ${users.lastName} ilike ${'%' + filters.search + '%'}
        )`
      : undefined;

    const where = and(roleFilter, activeFilter, searchFilter);

    const [rows, countRows] = await Promise.all([
      this.db
        .select({
          userId: users.userId,
          email: users.email,
          firstName: users.firstName,
          lastName: users.lastName,
          suspendedAt: users.suspendedAt,
          createdAt: users.createdAt,
          adminRoleId: users.adminRoleId,
          roleName: adminRoles.name,
        })
        .from(users)
        .leftJoin(
          adminRoles,
          and(
            eq(users.adminRoleId, adminRoles.roleId),
            eq(adminRoles.isDeleted, false),
          ),
        )
        .where(where)
        .orderBy(asc(users.email))
        .limit(limit)
        .offset(offset),
      this.db
        .select({ count: sql<number>`count(*)::int` })
        .from(users)
        .where(where),
    ]);

    const total = Number(countRows[0]?.count ?? 0);

    const userIds = rows.map((r) => r.userId);
    const lastSeenMap = new Map<string, Date | null>();

    if (userIds.length > 0) {
      const lastSeenRows = await this.db
        .select({
          userId: userDevices.userId,
          lastSeenAt: sql<string | null>`max(${userDevices.lastSeenAt})`,
        })
        .from(userDevices)
        .where(and(inArray(userDevices.userId, userIds), isNull(userDevices.revokedAt)))
        .groupBy(userDevices.userId);

      for (const r of lastSeenRows) {
        lastSeenMap.set(r.userId, r.lastSeenAt ? new Date(r.lastSeenAt) : null);
      }
    }

    return {
      data: rows.map((row) => ({
        id: row.userId,
        name: buildName(row.firstName, row.lastName, row.email),
        email: row.email,
        roleId: row.adminRoleId,
        roleName: row.roleName ?? null,
        isActive: row.suspendedAt === null,
        lastLoginAt: lastSeenMap.get(row.userId) ?? null,
        createdAt: row.createdAt,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(userId: string) {
    const [row] = await this.db
      .select({
        userId: users.userId,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        suspendedAt: users.suspendedAt,
        createdAt: users.createdAt,
        adminRoleId: users.adminRoleId,
        roleName: adminRoles.name,
      })
      .from(users)
      .leftJoin(
        adminRoles,
        and(
          eq(users.adminRoleId, adminRoles.roleId),
          eq(adminRoles.isDeleted, false),
        ),
      )
      .where(and(eq(users.userId, userId), eq(users.role, 'PLATFORM_ADMIN')))
      .limit(1);

    if (!row) {
      throw new NotFoundException(`Admin "${userId}" not found`);
    }

    return {
      id: row.userId,
      name: buildName(row.firstName, row.lastName, row.email),
      email: row.email,
      roleId: row.adminRoleId,
      roleName: row.roleName ?? null,
      isActive: row.suspendedAt === null,
      createdAt: row.createdAt,
    };
  }

  private async countOtherActiveAdmins(excludeUserId: string): Promise<number> {
    const [row] = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(users)
      .where(
        and(
          eq(users.role, 'PLATFORM_ADMIN'),
          isNull(users.suspendedAt),
          ne(users.userId, excludeUserId),
        ),
      );
    return Number(row?.count ?? 0);
  }

  private async validateRoleId(roleId: string): Promise<void> {
    const [role] = await this.db
      .select({ roleId: adminRoles.roleId })
      .from(adminRoles)
      .where(and(eq(adminRoles.roleId, roleId), eq(adminRoles.isDeleted, false)))
      .limit(1);
    if (!role) {
      throw new NotFoundException(`Admin role "${roleId}" not found`);
    }
  }

  async create(dto: CreateAdminDto) {
    const [existing] = await this.db
      .select({ userId: users.userId })
      .from(users)
      .where(sql`lower(${users.email}) = ${dto.email}`)
      .limit(1);

    if (existing) {
      throw new ConflictException(`A user with email "${dto.email}" already exists`);
    }

    if (dto.roleId != null) {
      await this.validateRoleId(dto.roleId);
    }

    const tempPassword = generateTemporaryPassword();
    const hashedPassword = await bcrypt.hash(tempPassword, 12);
    const { firstName, lastName } = splitName(dto.name);

    const insertValues: typeof users.$inferInsert = {
      email: dto.email,
      password: hashedPassword,
      firstName: firstName || undefined,
      lastName: lastName || undefined,
      role: 'PLATFORM_ADMIN',
      emailVerified: true,
      adminRoleId: dto.roleId ?? null,
    };

    if (dto.isActive === false) {
      insertValues.suspendedAt = new Date();
    }

    const [created] = await this.db
      .insert(users)
      .values(insertValues)
      .returning({
        userId: users.userId,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        suspendedAt: users.suspendedAt,
        createdAt: users.createdAt,
        adminRoleId: users.adminRoleId,
      });

    if (!created) {
      throw new Error('Insert returned no row');
    }

    let roleName: string | null = null;
    if (created.adminRoleId) {
      const [roleRow] = await this.db
        .select({ name: adminRoles.name })
        .from(adminRoles)
        .where(eq(adminRoles.roleId, created.adminRoleId))
        .limit(1);
      roleName = roleRow?.name ?? null;
    }

    return {
      id: created.userId,
      name: buildName(created.firstName, created.lastName, created.email),
      email: created.email,
      roleId: created.adminRoleId,
      roleName,
      isActive: created.suspendedAt === null,
      temporaryPassword: tempPassword,
      createdAt: created.createdAt,
    };
  }

  async update(userId: string, dto: UpdateAdminDto, currentUserId: string) {
    const existing = await this.findOne(userId);

    if (userId === currentUserId && dto.isActive === false) {
      throw new ForbiddenException('You cannot revoke your own admin access');
    }

    if (dto.isActive === false && existing.isActive) {
      if ((await this.countOtherActiveAdmins(userId)) === 0) {
        throw new ForbiddenException('Cannot suspend the last active admin account');
      }
    }

    if (dto.roleId != null) {
      await this.validateRoleId(dto.roleId);
    }

    const set: {
      updatedAt: Date;
      firstName?: string;
      lastName?: string;
      suspendedAt?: Date | null;
      adminRoleId?: string | null;
    } = { updatedAt: new Date() };

    if (dto.name !== undefined) {
      const { firstName, lastName } = splitName(dto.name);
      set.firstName = firstName;
      set.lastName = lastName;
    }

    if (dto.isActive === true) {
      set.suspendedAt = null;
    } else if (dto.isActive === false) {
      set.suspendedAt = new Date();
    }

    if ('roleId' in dto) {
      set.adminRoleId = dto.roleId ?? null;
    }

    const [updated] = await this.db
      .update(users)
      .set(set)
      .where(eq(users.userId, userId))
      .returning({
        userId: users.userId,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        suspendedAt: users.suspendedAt,
        createdAt: users.createdAt,
        adminRoleId: users.adminRoleId,
      });

    if (!updated) {
      throw new NotFoundException(`Admin "${userId}" not found`);
    }

    if (set.suspendedAt !== undefined) {
      this.accountSuspension.forget(userId);
    }

    let roleName: string | null = null;
    if (updated.adminRoleId) {
      const [roleRow] = await this.db
        .select({ name: adminRoles.name })
        .from(adminRoles)
        .where(eq(adminRoles.roleId, updated.adminRoleId))
        .limit(1);
      roleName = roleRow?.name ?? null;
    }

    return {
      id: updated.userId,
      name: buildName(updated.firstName, updated.lastName, updated.email),
      email: updated.email,
      roleId: updated.adminRoleId,
      roleName,
      isActive: updated.suspendedAt === null,
      createdAt: updated.createdAt,
    };
  }

  async remove(userId: string, currentUserId: string) {
    if (userId === currentUserId) {
      throw new ForbiddenException('You cannot revoke your own admin access');
    }

    const [row] = await this.db
      .select({ userId: users.userId })
      .from(users)
      .where(and(eq(users.userId, userId), eq(users.role, 'PLATFORM_ADMIN')))
      .limit(1);

    if (!row) {
      throw new NotFoundException(`Admin "${userId}" not found`);
    }

    if ((await this.countOtherActiveAdmins(userId)) === 0) {
      throw new ForbiddenException('Cannot remove the last active admin account');
    }

    await this.db
      .update(users)
      .set({ role: 'LEARNER', adminRoleId: null, updatedAt: new Date() })
      .where(eq(users.userId, userId));

    return { id: userId, revoked: true };
  }
}
