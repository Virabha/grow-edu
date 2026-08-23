import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, asc, eq, ilike, sql } from 'drizzle-orm';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { DATABASE_CONNECTION } from '../../database/database.module';
import * as schema from '../../database/schema';
import { adminRoles } from '../../database/schema';
import { CreateAdminRoleDto } from './dto/create-admin-role.dto';
import { UpdateAdminRoleDto } from './dto/update-admin-role.dto';

type AdminRoleRow = typeof adminRoles.$inferSelect;

function toResponse(row: AdminRoleRow) {
  return { ...row, id: row.roleId, memberCount: 0 };
}

function nameMatches(name: string) {
  return sql`lower(${adminRoles.name}) = lower(${name})`;
}

@Injectable()
export class AdminRolesService {
  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
  ) {}

  async findAll(filters: { search?: string; page?: number; limit?: number } = {}) {
    const limit = Math.min(filters.limit ?? 20, 100);
    const page = Math.max(filters.page ?? 1, 1);
    const offset = (page - 1) * limit;

    const notDeleted = eq(adminRoles.isDeleted, false);
    const where = filters.search
      ? and(notDeleted, ilike(adminRoles.name, `%${filters.search}%`))
      : notDeleted;

    const [rows, countRows] = await Promise.all([
      this.db
        .select()
        .from(adminRoles)
        .where(where)
        .orderBy(asc(adminRoles.name))
        .limit(limit)
        .offset(offset),
      this.db
        .select({ count: sql<number>`count(*)::int` })
        .from(adminRoles)
        .where(where),
    ]);

    const total = Number(countRows[0]?.count ?? 0);
    return {
      data: rows.map(toResponse),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(roleId: string) {
    const [row] = await this.db
      .select()
      .from(adminRoles)
      .where(and(eq(adminRoles.roleId, roleId), eq(adminRoles.isDeleted, false)))
      .limit(1);
    if (!row) {
      throw new NotFoundException(`Admin role "${roleId}" not found`);
    }
    return toResponse(row);
  }

  async create(dto: CreateAdminRoleDto) {
    const [existing] = await this.db
      .select({ roleId: adminRoles.roleId })
      .from(adminRoles)
      .where(and(nameMatches(dto.name), eq(adminRoles.isDeleted, false)))
      .limit(1);
    if (existing) {
      throw new ConflictException(`A role named "${dto.name}" already exists`);
    }

    const [created] = await this.db
      .insert(adminRoles)
      .values({
        name: dto.name,
        description: dto.description ?? null,
        permissions: dto.permissions,
        isSystem: false,
      })
      .returning();

    if (!created) {
      throw new Error('Insert returned no row');
    }
    return toResponse(created);
  }

  async update(roleId: string, dto: UpdateAdminRoleDto) {
    const existing = await this.findOne(roleId);
    if (existing.isSystem) {
      throw new ForbiddenException('System roles cannot be modified');
    }

    if (dto.name && dto.name.toLowerCase() !== existing.name.toLowerCase()) {
      const [conflict] = await this.db
        .select({ roleId: adminRoles.roleId })
        .from(adminRoles)
        .where(and(nameMatches(dto.name), eq(adminRoles.isDeleted, false)))
        .limit(1);
      if (conflict) {
        throw new ConflictException(`A role named "${dto.name}" already exists`);
      }
    }

    const set: Partial<typeof adminRoles.$inferInsert> = { updatedAt: new Date() };
    if (dto.name !== undefined) set.name = dto.name;
    if (dto.description !== undefined) set.description = dto.description;
    if (dto.permissions !== undefined) set.permissions = dto.permissions;

    const [updated] = await this.db
      .update(adminRoles)
      .set(set)
      .where(eq(adminRoles.roleId, roleId))
      .returning();

    if (!updated) {
      throw new NotFoundException(`Admin role "${roleId}" not found`);
    }
    return toResponse(updated);
  }

  async remove(roleId: string) {
    const existing = await this.findOne(roleId);
    if (existing.isSystem) {
      throw new ForbiddenException('System roles cannot be deleted');
    }
    await this.db
      .update(adminRoles)
      .set({ isDeleted: true, updatedAt: new Date() })
      .where(eq(adminRoles.roleId, roleId));
    return { id: roleId, deleted: true };
  }
}
