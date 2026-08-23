import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, eq, inArray } from 'drizzle-orm';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';

import { CLOCK, Clock } from '../common/clock';
import { DATABASE_CONNECTION } from '../database/database.module';
import * as schema from '../database/schema';
import {
  codingProblems,
  pathEnrolments,
  pathStageProgress,
  pathStages,
  problemSetItems,
  problemSets,
} from '../database/schema';
import {
  AddProblemSetItemDto,
  CreateProblemSetDto,
  ReorderProblemSetItemsDto,
  UpdateProblemSetDto,
} from './dto/problem-set.dto';

@Injectable()
export class ProblemSetsService {
  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async create(dto: CreateProblemSetDto, createdBy: string) {
    const now = this.clock.now();
    const [set] = await this.db
      .insert(problemSets)
      .values({
        title: dto.title,
        description: dto.description ?? null,
        createdBy,
        createdAt: now,
        updatedAt: now,
      })
      .returning();
    return set;
  }

  async list() {
    return this.db
      .select()
      .from(problemSets)
      .where(eq(problemSets.isDeleted, false));
  }

  async findOneAsStaff(setId: string) {
    const set = await this.loadSet(setId);
    if (!set) throw new NotFoundException({ code: 'PROBLEM_SET_NOT_FOUND', message: 'Problem set not found' });
    const items = await this.itemsFor(setId);
    return { ...set, items };
  }

  async findOneAsStudent(setId: string, userId: string) {
    const set = await this.loadSet(setId);
    if (!set) throw new NotFoundException({ code: 'PROBLEM_SET_NOT_FOUND', message: 'Problem set not found' });

    const accessible = await this.hasAccess(setId, userId);
    if (!accessible) throw new NotFoundException({ code: 'PROBLEM_SET_NOT_FOUND', message: 'Problem set not found' });

    const items = await this.itemsFor(setId);
    return { ...set, items };
  }

  async update(setId: string, dto: UpdateProblemSetDto) {
    await this.requireSet(setId);
    const [updated] = await this.db
      .update(problemSets)
      .set({ ...dto, updatedAt: this.clock.now() })
      .where(eq(problemSets.setId, setId))
      .returning();
    return updated;
  }

  async remove(setId: string) {
    await this.requireSet(setId);
    await this.db
      .update(problemSets)
      .set({ isDeleted: true, updatedAt: this.clock.now() })
      .where(eq(problemSets.setId, setId));
    return { deleted: true };
  }

  async addItem(setId: string, dto: AddProblemSetItemDto) {
    await this.requireSet(setId);

    const [problem] = await this.db
      .select({ problemId: codingProblems.problemId })
      .from(codingProblems)
      .where(and(eq(codingProblems.problemId, dto.problemId), eq(codingProblems.isDeleted, false)))
      .limit(1);
    if (!problem) throw new NotFoundException({ code: 'PROBLEM_NOT_FOUND', message: 'Problem not found' });

    const [item] = await this.db
      .insert(problemSetItems)
      .values({ setId, problemId: dto.problemId, ordinal: dto.ordinal })
      .returning();
    return item;
  }

  async reorderItems(setId: string, dto: ReorderProblemSetItemsDto) {
    await this.requireSet(setId);
    const OFFSET = 100_000;
    for (const entry of dto.items) {
      await this.db
        .update(problemSetItems)
        .set({ ordinal: entry.ordinal + OFFSET })
        .where(and(eq(problemSetItems.itemId, entry.itemId), eq(problemSetItems.setId, setId)));
    }
    for (const entry of dto.items) {
      await this.db
        .update(problemSetItems)
        .set({ ordinal: entry.ordinal })
        .where(and(eq(problemSetItems.itemId, entry.itemId), eq(problemSetItems.setId, setId)));
    }
    return this.itemsFor(setId);
  }

  async removeItem(setId: string, itemId: string) {
    await this.requireSet(setId);
    const [item] = await this.db
      .update(problemSetItems)
      .set({ isDeleted: true })
      .where(
        and(
          eq(problemSetItems.itemId, itemId),
          eq(problemSetItems.setId, setId),
          eq(problemSetItems.isDeleted, false),
        ),
      )
      .returning();
    if (!item) throw new NotFoundException({ code: 'ITEM_NOT_FOUND', message: 'Item not found' });
    return { deleted: true };
  }

  async hasAccess(setId: string, userId: string): Promise<boolean> {
    const [row] = await this.db
      .select({ enrolmentId: pathEnrolments.enrolmentId })
      .from(pathEnrolments)
      .innerJoin(pathStages, eq(pathStages.pathId, pathEnrolments.pathId))
      .innerJoin(
        pathStageProgress,
        and(
          eq(pathStageProgress.stageId, pathStages.stageId),
          eq(pathStageProgress.userId, userId),
        ),
      )
      .where(
        and(
          eq(pathEnrolments.userId, userId),
          eq(pathEnrolments.status, 'ACTIVE'),
          eq(pathStages.kind, 'PROBLEM_SET'),
          eq(pathStages.problemSetId, setId),
          eq(pathStages.isDeleted, false),
          inArray(pathStageProgress.state, ['OPEN', 'COMPLETE']),
        ),
      )
      .limit(1);
    return row !== undefined;
  }

  private async loadSet(setId: string) {
    const [set] = await this.db
      .select()
      .from(problemSets)
      .where(and(eq(problemSets.setId, setId), eq(problemSets.isDeleted, false)))
      .limit(1);
    return set ?? null;
  }

  private async requireSet(setId: string) {
    const set = await this.loadSet(setId);
    if (!set) throw new NotFoundException({ code: 'PROBLEM_SET_NOT_FOUND', message: 'Problem set not found' });
    return set;
  }

  private async itemsFor(setId: string) {
    return this.db
      .select()
      .from(problemSetItems)
      .where(and(eq(problemSetItems.setId, setId), eq(problemSetItems.isDeleted, false)))
      .orderBy(asc(problemSetItems.ordinal));
  }
}
