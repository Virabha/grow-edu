import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { asc, count, eq } from 'drizzle-orm';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import * as schema from '../database/schema';
import { themes } from '../database/schema';
import { DATABASE_CONNECTION } from '../database/database.module';
import { CreateThemeDto, UpdateThemeDto } from './dto/theme.dto';

type Db = PostgresJsDatabase<typeof schema>;

function toRow(row: typeof themes.$inferSelect) {
  return {
    id: row.themeId,
    name: row.name,
    tokens: row.tokens,
    isActive: row.isActive,
    isDeleted: row.isDeleted,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

@Injectable()
export class ThemesService {
  constructor(
    @Inject(DATABASE_CONNECTION) private readonly db: Db,
  ) {}

  async list(page: number, limit: number) {
    const offset = (page - 1) * limit;
    const [totalResult, rows] = await Promise.all([
      this.db.select({ count: count() }).from(themes).where(eq(themes.isDeleted, false)),
      this.db
        .select()
        .from(themes)
        .where(eq(themes.isDeleted, false))
        .orderBy(asc(themes.name))
        .limit(limit)
        .offset(offset),
    ]);
    const total = totalResult[0]?.count ?? 0;
    return {
      data: rows.map(toRow),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async getById(themeId: string) {
    const [row] = await this.db
      .select()
      .from(themes)
      .where(eq(themes.themeId, themeId))
      .limit(1);
    if (!row || row.isDeleted) throw new NotFoundException(`Theme ${themeId} not found`);
    return toRow(row);
  }

  async create(dto: CreateThemeDto) {
    const [existing] = await this.db
      .select({ themeId: themes.themeId })
      .from(themes)
      .where(eq(themes.name, dto.name))
      .limit(1);
    if (existing) throw new ConflictException(`Theme named "${dto.name}" already exists`);
    const [row] = await this.db
      .insert(themes)
      .values({
        name: dto.name,
        tokens: dto.tokens ?? {},
      })
      .returning();
    return toRow(row);
  }

  async update(themeId: string, dto: UpdateThemeDto) {
    await this.getById(themeId);
    const [row] = await this.db
      .update(themes)
      .set({
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.tokens !== undefined && { tokens: dto.tokens }),
        updatedAt: new Date(),
      })
      .where(eq(themes.themeId, themeId))
      .returning();
    return toRow(row);
  }

  async remove(themeId: string) {
    await this.getById(themeId);
    await this.db
      .update(themes)
      .set({ isDeleted: true, isActive: false, updatedAt: new Date() })
      .where(eq(themes.themeId, themeId));
    return { deleted: true, themeId };
  }

  async activate(themeId: string) {
    await this.getById(themeId);
    await this.db.transaction(async (tx) => {
      await tx
        .update(themes)
        .set({ isActive: false, updatedAt: new Date() })
        .where(eq(themes.isDeleted, false));
      await tx
        .update(themes)
        .set({ isActive: true, updatedAt: new Date() })
        .where(eq(themes.themeId, themeId));
    });
    return this.getById(themeId);
  }
}
