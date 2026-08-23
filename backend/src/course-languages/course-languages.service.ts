import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { sql } from 'drizzle-orm';
import { DATABASE_CONNECTION } from '../database/database.module';
import * as schema from '../database/schema';
import { CreateCourseLanguageDto } from './dto/create-course-language.dto';
import { UpdateCourseLanguageDto } from './dto/update-course-language.dto';
import { FilterCourseLanguagesDto } from './dto/filter-course-languages.dto';

const MAX_LIMIT = 100;

type CourseLanguageRow = {
  id: string;
  name: string;
  code: string;
  display_order: number;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
} & Record<string, unknown>;

@Injectable()
export class CourseLanguagesService {
  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
  ) {}

  async findAll(query: FilterCourseLanguagesDto) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, MAX_LIMIT);
    const offset = (page - 1) * limit;
    const search = query.search?.trim();

    const whereClause = search
      ? sql`WHERE (cl.name ILIKE ${'%' + search + '%'} OR cl.code ILIKE ${'%' + search + '%'})`
      : sql``;

    const [rows, countRows] = await Promise.all([
      this.db.execute<CourseLanguageRow & { course_count: string }>(sql`
        SELECT
          cl.id,
          cl.name,
          cl.code,
          cl.display_order,
          cl.is_active,
          cl.created_at,
          cl.updated_at,
          COALESCE((
            SELECT COUNT(*)::int
            FROM batches b
            WHERE b.language = cl.name
              AND b.is_deleted = false
          ), 0) AS course_count
        FROM course_languages cl
        ${whereClause}
        ORDER BY cl.display_order ASC, cl.name ASC
        LIMIT ${limit} OFFSET ${offset}
      `),
      this.db.execute<{ total: string }>(sql`
        SELECT COUNT(*)::int AS total FROM course_languages cl ${whereClause}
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
    const rows = await this.db.execute<CourseLanguageRow & { course_count: string }>(sql`
      SELECT
        cl.id,
        cl.name,
        cl.code,
        cl.display_order,
        cl.is_active,
        cl.created_at,
        cl.updated_at,
        COALESCE((
          SELECT COUNT(*)::int
          FROM batches b
          WHERE b.language = cl.name
            AND b.is_deleted = false
        ), 0) AS course_count
      FROM course_languages cl
      WHERE cl.id = ${id}
      LIMIT 1
    `);

    if (!rows[0]) throw new NotFoundException(`Course language ${id} not found`);
    return this.toResponse(rows[0]);
  }

  async create(dto: CreateCourseLanguageDto) {
    const existing = await this.db.execute<{ id: string }>(sql`
      SELECT id FROM course_languages WHERE code = ${dto.code} LIMIT 1
    `);
    if (existing[0]) throw new ConflictException(`Language with code "${dto.code}" already exists`);

    const id = crypto.randomUUID();
    await this.db.execute(sql`
      INSERT INTO course_languages (id, name, code, display_order, is_active, created_at, updated_at)
      VALUES (
        ${id},
        ${dto.name},
        ${dto.code},
        ${dto.displayOrder ?? 0},
        ${dto.isActive ?? true},
        NOW(),
        NOW()
      )
    `);
    return this.findOne(id);
  }

  async update(id: string, dto: UpdateCourseLanguageDto) {
    await this.findOne(id);

    if (dto.code) {
      const existing = await this.db.execute<{ id: string }>(sql`
        SELECT id FROM course_languages WHERE code = ${dto.code} AND id != ${id} LIMIT 1
      `);
      if (existing[0]) throw new ConflictException(`Language with code "${dto.code}" already exists`);
    }

    await this.db.execute(sql`
      UPDATE course_languages SET
        name         = COALESCE(${dto.name ?? null}, name),
        code         = COALESCE(${dto.code ?? null}, code),
        display_order = COALESCE(${dto.displayOrder ?? null}, display_order),
        is_active    = COALESCE(${dto.isActive ?? null}, is_active),
        updated_at   = NOW()
      WHERE id = ${id}
    `);

    return this.findOne(id);
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.db.execute(sql`DELETE FROM course_languages WHERE id = ${id}`);
    return { message: 'Deleted' };
  }

  private toResponse(r: CourseLanguageRow & { course_count?: string }) {
    return {
      id: r.id,
      name: r.name,
      code: r.code,
      displayOrder: Number(r.display_order),
      isActive: Boolean(r.is_active),
      courseCount: Number(r.course_count ?? 0),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }
}
