import { Injectable, NotFoundException } from '@nestjs/common';
import { Inject } from '@nestjs/common';
import { eq, desc, sql } from 'drizzle-orm';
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

  async findAll(filters?: { search?: string; page?: number; limit?: number }) {
    const page = filters?.page || 1;
    const limit = Math.min(filters?.limit || 10, MAX_PAGE_LIMIT);
    const offset = (page - 1) * limit;

    const term = filters?.search?.trim() ?? '';
    const whereClause =
      term === ''
        ? undefined
        : ilikeLiteral(companies.name, containsPattern(term));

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

  async findOne(id: string) {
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
    const [userRow] = await this.db
      .select({ companyId: users.companyId })
      .from(users)
      .where(eq(users.userId, userId))
      .limit(1);

    if (!userRow?.companyId) {
      return { status: 'not_linked' as const, company: null };
    }

    const [company] = await this.db
      .select()
      .from(companies)
      .where(eq(companies.companyId, userRow.companyId))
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

    return this.findOne(newCompany.companyId);
  }

  async update(id: string, dto: UpdateCompanyDto, userId: string, userRole: string) {
    if (userRole === 'CORPORATE_ADMIN') {
      const [userRow] = await this.db
        .select({ companyId: users.companyId })
        .from(users)
        .where(eq(users.userId, userId))
        .limit(1);

      if (!userRow?.companyId || userRow.companyId !== id) {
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
      return this.findOne(id);
    }

    const [updated] = await this.db
      .update(companies)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(companies.companyId, id))
      .returning({ companyId: companies.companyId });

    if (!updated) {
      throw new NotFoundException(`Company with ID ${id} not found`);
    }

    return this.findOne(updated.companyId);
  }

  async delete(id: string, userRole: string) {
    if (userRole !== 'PLATFORM_ADMIN') {
      throw new NotFoundException('Company not found');
    }

    await this.db.delete(companies).where(eq(companies.companyId, id));

    return { message: 'Company deleted successfully' };
  }
}
