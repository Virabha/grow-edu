import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { sql } from 'drizzle-orm';
import { DATABASE_CONNECTION } from '../database/database.module';
import * as schema from '../database/schema';
import { CreateCourseLevelDto } from './dto/create-course-level.dto';
import { UpdateCourseLevelDto } from './dto/update-course-level.dto';
import { FilterCourseLevelsDto } from './dto/filter-course-levels.dto';

const MAX_LIMIT = 100;

type CourseLevelRow = {
  id: string;
  name: string;
  code: string;
  description: string | null;
  display_order: number;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
} & Record<string, unknown>;

@Injectable()
export class CourseLevelsService {
  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
  ) {}

  async findAll(query: FilterCourseLevelsDto) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, MAX_LIMIT);
    const offset = (page - 1) * limit;
    const search = query.search?.trim();

    const whereClause = search
      ? sql`WHERE (cl.name ILIKE ${'%' + search + '%'} OR cl.code ILIKE ${'%' + search + '%'})`
      : sql``;

    const [rows, countRows] = await Promise.all([
      this.db.execute<CourseLevelRow & { course_count: string }>(sql`
        SELECT
          cl.id,
          cl.name,
          cl.code,
          cl.description,
          cl.display_order,
          cl.is_active,
          cl.created_at,
          cl.updated_at,
          COALESCE((
            SELECT COUNT(*)::int
            FROM batches b
            WHERE b.level_id = cl.id
              AND b.is_deleted = false
          ), 0) AS course_count
        FROM course_levels cl
        ${whereClause}
        ORDER BY cl.display_order ASC, cl.name ASC
        LIMIT ${limit} OFFSET ${offset}
      `),
      this.db.execute<{ total: string }>(sql`
        SELECT COUNT(*)::int AS total FROM course_levels cl ${whereClause}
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
    const rows = await this.db.execute<CourseLevelRow & { course_count: string }>(sql`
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
          WHERE b.level_id = cl.id
            AND b.is_deleted = false
        ), 0) AS course_count
      FROM course_levels cl
      WHERE cl.id = ${id}
      LIMIT 1
    `);

    if (!rows[0]) throw new NotFoundException(`Course level ${id} not found`);
    return this.toResponse(rows[0]);
  }

  async create(dto: CreateCourseLevelDto) {
    const existing = await this.db.execute<{ id: string }>(sql`
      SELECT id FROM course_levels WHERE code = ${dto.code} LIMIT 1
    `);
    if (existing[0]) throw new ConflictException(`Level with code "${dto.code}" already exists`);

    const id = crypto.randomUUID();
    await this.db.execute(sql`
      INSERT INTO course_levels (id, name, code, description, display_order, is_active, created_at, updated_at)
      VALUES (
        ${id},
        ${dto.name},
        ${dto.code},
        ${dto.description ?? null},
        ${dto.displayOrder ?? 0},
        ${dto.isActive ?? true},
        NOW(),
        NOW()
      )
    `);
    return this.findOne(id);
  }

  async update(id: string, dto: UpdateCourseLevelDto) {
    await this.findOne(id);

    if (dto.code) {
      const existing = await this.db.execute<{ id: string }>(sql`
        SELECT id FROM course_levels WHERE code = ${dto.code} AND id != ${id} LIMIT 1
      `);
      if (existing[0]) throw new ConflictException(`Level with code "${dto.code}" already exists`);
    }

    await this.db.execute(sql`
      UPDATE course_levels SET
        name         = COALESCE(${dto.name ?? null}, name),
        code         = COALESCE(${dto.code ?? null}, code),
        description  = COALESCE(${dto.description ?? null}, description),
        display_order = COALESCE(${dto.displayOrder ?? null}, display_order),
        is_active    = COALESCE(${dto.isActive ?? null}, is_active),
        updated_at   = NOW()
      WHERE id = ${id}
    `);

    return this.findOne(id);
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.db.execute(sql`DELETE FROM course_levels WHERE id = ${id}`);
    return { message: 'Deleted' };
  }

  private toResponse(r: CourseLevelRow & { course_count?: string }) {
    return {
      id: r.id,
      name: r.name,
      code: r.code,
      displayOrder: Number(r.display_order),
      isActive: Boolean(r.is_active),
      description: r.description ?? null,
      courseCount: Number(r.course_count ?? 0),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }
}
