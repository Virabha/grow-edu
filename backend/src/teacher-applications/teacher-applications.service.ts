import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { sql } from 'drizzle-orm';
import { DATABASE_CONNECTION } from '../database/database.module';
import * as schema from '../database/schema';
import { CreateTeacherApplicationDto } from './dto/create-teacher-application.dto';
import { FilterTeacherApplicationsDto } from './dto/filter-teacher-applications.dto';
import { UpdateTeacherApplicationStatusDto } from './dto/update-application-status.dto';

const MAX_LIMIT = 100;

type ApplicationRow = {
  application_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  experience_years: number | null;
  skills: Record<string, unknown> | null;
  why_join: string | null;
  status: string;
  created_at: Date;
  updated_at: Date;
} & Record<string, unknown>;

@Injectable()
export class TeacherApplicationsService {
  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
  ) {}

  async submit(dto: CreateTeacherApplicationDto) {
    const existing = await this.db.execute<{ application_id: string }>(sql`
      SELECT application_id FROM teacher_applications
      WHERE email = ${dto.email.toLowerCase()} AND status = 'PENDING'
      LIMIT 1
    `);

    if (existing[0]) {
      throw new ConflictException(
        'A pending application from this email address already exists.',
      );
    }

    const id = crypto.randomUUID();
    const skillsPayload = JSON.stringify({
      expertise: dto.expertise ?? null,
      qualification: dto.qualification ?? null,
      firstName: dto.firstName ?? null,
      lastName: dto.lastName ?? null,
    });

    await this.db.execute(sql`
      INSERT INTO teacher_applications
        (application_id, full_name, email, phone, experience_years, skills, why_join, status, created_at, updated_at)
      VALUES (
        ${id},
        ${dto.fullName},
        ${dto.email.toLowerCase()},
        ${dto.phone ?? null},
        ${dto.experienceYears ?? null},
        ${skillsPayload}::jsonb,
        ${dto.bio ?? null},
        'PENDING',
        NOW(),
        NOW()
      )
    `);

    return this.findOne(id);
  }

  async findAll(query: FilterTeacherApplicationsDto) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, MAX_LIMIT);
    const offset = (page - 1) * limit;
    const statusFilter = query.status ?? null;
    const search = query.search ? `%${query.search}%` : null;

    const [rows, countRows] = await Promise.all([
      this.db.execute<ApplicationRow>(sql`
        SELECT * FROM teacher_applications
        WHERE (${statusFilter}::text IS NULL OR status = ${statusFilter}::teacher_application_status)
          AND (${search}::text IS NULL OR full_name ILIKE ${search} OR email ILIKE ${search})
        ORDER BY created_at DESC
        LIMIT ${limit} OFFSET ${offset}
      `),
      this.db.execute<{ total: string }>(sql`
        SELECT COUNT(*)::int AS total FROM teacher_applications
        WHERE (${statusFilter}::text IS NULL OR status = ${statusFilter}::teacher_application_status)
          AND (${search}::text IS NULL OR full_name ILIKE ${search} OR email ILIKE ${search})
      `),
    ]);

    const total = Number(countRows[0]?.total ?? 0);

    return {
      data: rows.map((r) => this.toResponse(r)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const rows = await this.db.execute<ApplicationRow>(sql`
      SELECT * FROM teacher_applications WHERE application_id = ${id} LIMIT 1
    `);
    if (!rows[0]) throw new NotFoundException(`Application ${id} not found`);
    return this.toResponse(rows[0]);
  }

  async updateStatus(id: string, dto: UpdateTeacherApplicationStatusDto) {
    await this.findOne(id);
    await this.db.execute(sql`
      UPDATE teacher_applications
      SET status = ${dto.status}::teacher_application_status, updated_at = NOW()
      WHERE application_id = ${id}
    `);
    return this.findOne(id);
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.db.execute(sql`DELETE FROM teacher_applications WHERE application_id = ${id}`);
    return { message: 'Deleted' };
  }

  private toResponse(r: ApplicationRow) {
    return {
      applicationId: r.application_id,
      fullName: r.full_name,
      email: r.email,
      phone: r.phone,
      experienceYears: r.experience_years,
      skills: r.skills,
      whyJoin: r.why_join,
      status: r.status,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }
}
