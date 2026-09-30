import { Injectable, NotFoundException } from '@nestjs/common';
import { Inject } from '@nestjs/common';
import { SQL, and, eq, desc, sql } from 'drizzle-orm';
import { companies, users } from '../database/schema';
import { DATABASE_CONNECTION } from '../database/database.module';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import * as schema from '../database/schema';
import { CreateCompanyDto } from './dto/create-company.dto';
import {
  CLEARABLE_COMPANY_FIELDS,
  UpdateCompanyDto,
} from './dto/update-company.dto';
import { containsPattern, ilikeLiteral } from './like-pattern';

export { escapeLikePattern } from './like-pattern';

const MAX_PAGE_LIMIT = 100;
const MAX_COMPANY_USERS = 50;

type CompanyPatch = {
  name?: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
};

export type CompanyActor = { userId: string; role: string };

export function normaliseScopeId(raw: string | null | undefined): string | null {
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  return trimmed === '' ? null : trimmed;
}

export function buildCompanyPatch(dto: UpdateCompanyDto): CompanyPatch {
  const patch: CompanyPatch = {};

  if ('name' in dto && dto.name !== undefined && dto.name !== null) {
    patch.name = dto.name;
  }

  for (const field of CLEARABLE_COMPANY_FIELDS) {
    if (field in dto && dto[field] !== undefined) {
      patch[field] = dto[field] ?? null;
    }
  }

  return patch;
}

@Injectable()
export class CompaniesService {
  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
  ) {}

  private async companyIdForUser(userId: string): Promise<string | null> {
    const [row] = await this.db
      .select({ companyId: users.companyId })
      .from(users)
      .where(eq(users.userId, userId))
      .limit(1);

    return normaliseScopeId(row?.companyId);
  }

  private async assertMayRead(companyId: string, actor: CompanyActor) {
    if (actor.role === 'PLATFORM_ADMIN') return;

    const own = await this.companyIdForUser(actor.userId);
    if (own === null || own !== companyId) {
      throw new NotFoundException(`Company with ID ${companyId} not found`);
    }
  }

  async findAll(
    filters: { search?: string; page?: number; limit?: number } | undefined,
    actor: CompanyActor,
  ) {
    const page = filters?.page || 1;
    const limit = Math.min(filters?.limit || 10, MAX_PAGE_LIMIT);
    const offset = (page - 1) * limit;

    const conditions: SQL[] = [];

    if (actor.role !== 'PLATFORM_ADMIN') {
      const own = await this.companyIdForUser(actor.userId);
      if (own === null) {
        return {
          data: [],
          pagination: { page, limit, total: 0, totalPages: 0 },
        };
      }
      conditions.push(eq(companies.companyId, own));
    }

    const term = filters?.search?.trim() ?? '';
    if (term !== '') {
      conditions.push(ilikeLiteral(companies.name, containsPattern(term)));
    }

    const whereClause =
      conditions.length === 0 ? undefined : and(...conditions);

    const [allCompanies, total] = await Promise.all([
      this.db
        .select()
        .from(companies)
        .where(whereClause)
        .orderBy(desc(companies.createdAt))
        .limit(limit)
        .offset(offset),
      this.db
        .select({ count: sql<number>`count(*)::int` })
        .from(companies)
        .where(whereClause),
    ]);

    const totalCount = Number(total[0]?.count || 0);

    return {
      data: allCompanies,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit),
      },
    };
  }

  async findOne(id: string, actor: CompanyActor) {
    await this.assertMayRead(id, actor);
    return this.loadCompany(id);
  }

  private async loadCompany(id: string) {
    const [company] = await this.db
      .select()
      .from(companies)
      .where(eq(companies.companyId, id))
      .limit(1);

    if (!company) {
      throw new NotFoundException(`Company with ID ${id} not found`);
    }

    const admins = await this.db
      .select({
        id: users.userId,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
      })
      .from(users)
      .where(eq(users.companyId, id))
      .orderBy(desc(users.createdAt), desc(users.userId))
      .limit(MAX_COMPANY_USERS);

    return {
      ...company,
      admins,
    };
  }

  async findMyCompany(userId: string) {
    const own = await this.companyIdForUser(userId);

    if (own === null) {
      return { status: 'not_linked' as const, company: null };
    }

    const [company] = await this.db
      .select()
      .from(companies)
      .where(eq(companies.companyId, own))
      .limit(1);

    if (!company) {
      return { status: 'record_unavailable' as const, company: null };
    }

    const admins = await this.db
      .select({
        id: users.userId,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
      })
      .from(users)
      .where(eq(users.companyId, company.companyId))
      .orderBy(desc(users.createdAt), desc(users.userId))
      .limit(MAX_COMPANY_USERS);

    return { status: 'ok' as const, company: { ...company, admins } };
  }

  async create(dto: CreateCompanyDto, userRole: string) {
    if (userRole !== 'PLATFORM_ADMIN') {
      throw new NotFoundException('Company not found');
    }

    const [newCompany] = await this.db
      .insert(companies)
      .values(dto)
      .returning({ companyId: companies.companyId });

    return this.loadCompany(newCompany.companyId);
  }

  async update(id: string, dto: UpdateCompanyDto, userId: string, userRole: string) {
    if (userRole === 'CORPORATE_ADMIN') {
      const own = await this.companyIdForUser(userId);

      if (own === null || own !== id) {
        throw new NotFoundException('Company not found');
      }

      return this.applyPatch(id, dto);
    }

    if (userRole !== 'PLATFORM_ADMIN') {
      throw new NotFoundException('Company not found');
    }

    return this.applyPatch(id, dto);
  }

  private async applyPatch(id: string, dto: UpdateCompanyDto) {
    const patch = buildCompanyPatch(dto);

    if (Object.keys(patch).length === 0) {
      return this.loadCompany(id);
    }

    const [updated] = await this.db
      .update(companies)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(companies.companyId, id))
      .returning({ companyId: companies.companyId });

    if (!updated) {
      throw new NotFoundException(`Company with ID ${id} not found`);
    }

    return this.loadCompany(updated.companyId);
  }

  async delete(id: string, userRole: string) {
    if (userRole !== 'PLATFORM_ADMIN') {
      throw new NotFoundException('Company not found');
    }

    await this.db.delete(companies).where(eq(companies.companyId, id));

    return { message: 'Company deleted successfully' };
  }
}
