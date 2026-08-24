import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { asc, count, eq, inArray } from 'drizzle-orm';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import * as schema from '../database/schema';
import { homeSections } from '../database/schema';
import { DATABASE_CONNECTION } from '../database/database.module';
import { CreateHomeSectionDto, UpdateHomeSectionDto } from './dto/home-section.dto';
import { RevalidationService, REVALIDATE_TAGS } from '../site-config/revalidation.service';

type Db = PostgresJsDatabase<typeof schema>;

function toRow(row: typeof homeSections.$inferSelect) {
  return {
    id: row.sectionId,
    name: row.title,
    key: row.key,
    subtitle: row.subtitle,
    displayOrder: row.displayOrder,
    isVisible: row.visible,
    config: row.config,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

@Injectable()
export class HomeSectionsService {
  constructor(
    @Inject(DATABASE_CONNECTION) private readonly db: Db,
    private readonly revalidation: RevalidationService,
  ) {}

  async list(page: number, limit: number) {
    const offset = (page - 1) * limit;
    const [totalResult, rows] = await Promise.all([
      this.db.select({ count: count() }).from(homeSections),
      this.db
        .select()
        .from(homeSections)
        .orderBy(asc(homeSections.displayOrder), asc(homeSections.createdAt))
        .limit(limit)
        .offset(offset),
    ]);
    const total = totalResult[0]?.count ?? 0;
    return {
      data: rows.map(toRow),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async listPublic() {
    const rows = await this.db
      .select()
      .from(homeSections)
      .where(eq(homeSections.visible, true))
      .orderBy(asc(homeSections.displayOrder), asc(homeSections.createdAt));
    return rows.map(toRow);
  }

  async getById(sectionId: string) {
    const [row] = await this.db
      .select()
      .from(homeSections)
      .where(eq(homeSections.sectionId, sectionId))
      .limit(1);
    if (!row) throw new NotFoundException(`Home section ${sectionId} not found`);
    return toRow(row);
  }

  async create(dto: CreateHomeSectionDto) {
    const [row] = await this.db
      .insert(homeSections)
      .values({
        key: dto.key,
        title: dto.name ?? dto.key,
        subtitle: dto.subtitle ?? null,
        displayOrder: dto.displayOrder ?? 0,
        visible: dto.visible ?? true,
        config: dto.config ?? {},
      })
      .returning();
    this.revalidation.trigger(REVALIDATE_TAGS.homeSections);
    return toRow(row);
  }

  async update(sectionId: string, dto: UpdateHomeSectionDto) {
    await this.getById(sectionId);
    const visible = dto.isVisible ?? dto.visible;
    const [row] = await this.db
      .update(homeSections)
      .set({
        ...(dto.name !== undefined && { title: dto.name }),
        ...(dto.subtitle !== undefined && { subtitle: dto.subtitle }),
        ...(dto.displayOrder !== undefined && { displayOrder: dto.displayOrder }),
        ...(visible !== undefined && { visible }),
        ...(dto.config !== undefined && { config: dto.config }),
        updatedAt: new Date(),
      })
      .where(eq(homeSections.sectionId, sectionId))
      .returning();
    this.revalidation.trigger(REVALIDATE_TAGS.homeSections);
    return toRow(row);
  }

  async remove(sectionId: string) {
    await this.getById(sectionId);
    await this.db
      .delete(homeSections)
      .where(eq(homeSections.sectionId, sectionId));
    this.revalidation.trigger(REVALIDATE_TAGS.homeSections);
    return { deleted: true, sectionId };
  }

  async reorder(order: string[]) {
    if (order.length === 0) return { reordered: 0 };
    const rows = await this.db
      .select({ sectionId: homeSections.sectionId })
      .from(homeSections)
      .where(inArray(homeSections.sectionId, order));
    if (rows.length !== order.length) {
      const found = new Set(rows.map((r) => r.sectionId));
      const missing = order.filter((id) => !found.has(id));
      throw new BadRequestException(`Unknown section ids: ${missing.join(', ')}`);
    }
    await this.db.transaction(async (tx) => {
      for (let i = 0; i < order.length; i++) {
        await tx
          .update(homeSections)
          .set({ displayOrder: i, updatedAt: new Date() })
          .where(eq(homeSections.sectionId, order[i]));
      }
    });
    this.revalidation.trigger(REVALIDATE_TAGS.homeSections);
    return { reordered: order.length };
  }
}
