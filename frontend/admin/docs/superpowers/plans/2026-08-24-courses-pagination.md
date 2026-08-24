# Courses List — Server-Side Pagination, Filtering, and Sorting Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move all filtering and sorting for the admin courses list to the server and add server-side pagination so every page returns the correct row count regardless of filter combination.

**Architecture:** Add `createdFrom`, `createdTo`, and `orderBy` to `FilterBatchesDto`; wire them into `findAll`; extend `BatchFilters` on the frontend; rewrite `AdminCoursesPage` to drive everything through the query and render a pagination control.

**Tech Stack:** NestJS + Drizzle ORM (backend); Next.js 14, TanStack Query v4, TypeScript (frontend).

**Spec:** This plan is self-contained. All requirements are from the in-conversation task brief.

## Global Constraints

- ZERO code comments — not a single `//` or `/* */` line anywhere.
- No `any`, `as unknown as`, `@ts-ignore`, non-null assertions (`!`), or undescribed `@ts-expect-error`.
- TanStack Query v4: use `isLoading`, never `isPending` (v5 API; causes real bugs here).
- BANNED from touching: anything under `src/features/courses/components/`.
- Backend files in scope: `src/batches/dto/filter-batches.dto.ts`, `src/batches/catalogue/batch-catalogue.service.ts`, `backend/test/<new-spec>.int-spec.ts`.
- Frontend files in scope: `frontend/admin/src/app/(authenticated)/admin/courses/page.tsx`, `frontend/admin/src/features/batches/types/index.ts`.
- All paths below are relative to the monorepo root `D:\projects\groedu\` unless stated.
- Integration tests must run with `--runInBand` due to shared Neon DB.
- Run tests from `backend/` directory: `npx jest --config jest.integration.config.js test/<spec>.int-spec.ts --runInBand`

---

## File Map

| File | Action | What changes |
|---|---|---|
| `backend/src/batches/dto/filter-batches.dto.ts` | Modify | Add `createdFrom`, `createdTo`, `orderBy` fields |
| `backend/src/batches/catalogue/batch-catalogue.service.ts` | Modify | Apply date range conditions; replace hardcoded `orderBy` with conditional driven by `filters.orderBy` |
| `backend/test/batch-list-pagination.int-spec.ts` | Create | Integration tests covering pagination, deliveryMode, date range, all four sort orders |
| `frontend/admin/src/features/batches/types/index.ts` | Modify | Add `deliveryMode`, `createdFrom`, `createdTo`, `orderBy` to `BatchFilters` |
| `frontend/admin/src/app/(authenticated)/admin/courses/page.tsx` | Modify | Remove client-side filter/sort; add `page` state; pass all filters server-side; add pagination UI; add search debounce |

---

## Task 1 — Extend FilterBatchesDto

**Files:**
- Modify: `backend/src/batches/dto/filter-batches.dto.ts`

**Interfaces:**
- Produces: `FilterBatchesDto.createdFrom?: string`, `FilterBatchesDto.createdTo?: string`, `FilterBatchesDto.orderBy?: "newest" | "oldest" | "title_asc" | "title_desc"` — consumed by Task 2 and the integration test.

- [ ] **Step 1: Read the current file**

  Read `backend/src/batches/dto/filter-batches.dto.ts` before editing.

- [ ] **Step 2: Add the three new fields**

  Replace the existing file content with:

  ```ts
  import { ApiProperty } from "@nestjs/swagger";
  import { Transform } from "class-transformer";
  import {
    IsBoolean,
    IsDateString,
    IsEnum,
    IsOptional,
    IsString,
  } from "class-validator";
  import { PaginationDto } from "../../common/dto/pagination.dto";

  export const BATCH_ORDER_BY_VALUES = [
    "newest",
    "oldest",
    "title_asc",
    "title_desc",
  ] as const;

  export type BatchOrderBy = (typeof BATCH_ORDER_BY_VALUES)[number];

  export class FilterBatchesDto extends PaginationDto {
    @ApiProperty({ required: false })
    @IsString()
    @IsOptional()
    search?: string;

    @ApiProperty({ required: false })
    @IsString()
    @IsOptional()
    targetExam?: string;

    @ApiProperty({
      enum: ["DRAFT", "UPCOMING", "ONGOING", "COMPLETED", "ARCHIVED"],
      required: false,
    })
    @IsEnum(["DRAFT", "UPCOMING", "ONGOING", "COMPLETED", "ARCHIVED"])
    @IsOptional()
    status?: "DRAFT" | "UPCOMING" | "ONGOING" | "COMPLETED" | "ARCHIVED";

    @ApiProperty({ required: false })
    @IsString()
    @IsOptional()
    categoryId?: string;

    @ApiProperty({ enum: ["LIVE", "RECORDED", "HYBRID"], required: false })
    @IsEnum(["LIVE", "RECORDED", "HYBRID"])
    @IsOptional()
    deliveryMode?: "LIVE" | "RECORDED" | "HYBRID";

    @ApiProperty({ required: false })
    @IsString()
    @IsOptional()
    instructorId?: string;

    @ApiProperty({
      enum: ["DRAFT", "PENDING_REVIEW", "CHANGES_REQUESTED", "APPROVED"],
      required: false,
    })
    @IsEnum(["DRAFT", "PENDING_REVIEW", "CHANGES_REQUESTED", "APPROVED"])
    @IsOptional()
    reviewState?: "DRAFT" | "PENDING_REVIEW" | "CHANGES_REQUESTED" | "APPROVED";

    @ApiProperty({ required: false, type: Boolean })
    @IsOptional()
    @Transform(({ value }) => {
      if (value === "true" || value === true) return true;
      if (value === "false" || value === false) return false;
      return undefined;
    })
    @IsBoolean()
    isActive?: boolean;

    @ApiProperty({ required: false, description: "ISO date YYYY-MM-DD, inclusive lower bound on createdAt" })
    @IsDateString()
    @IsOptional()
    createdFrom?: string;

    @ApiProperty({ required: false, description: "ISO date YYYY-MM-DD, inclusive upper bound on createdAt" })
    @IsDateString()
    @IsOptional()
    createdTo?: string;

    @ApiProperty({ enum: BATCH_ORDER_BY_VALUES, required: false })
    @IsEnum(BATCH_ORDER_BY_VALUES)
    @IsOptional()
    orderBy?: BatchOrderBy;
  }
  ```

- [ ] **Step 3: Verify TypeScript compiles in the backend**

  Run from `D:\projects\groedu\backend`:
  ```
  npx tsc --noEmit
  ```
  Expected: exits 0 with no errors.

- [ ] **Step 4: Commit**

  ```bash
  git add backend/src/batches/dto/filter-batches.dto.ts
  git commit -m "feat(batches): add createdFrom, createdTo, orderBy to FilterBatchesDto"
  ```

---

## Task 2 — Wire New Filters into findAll

**Files:**
- Modify: `backend/src/batches/catalogue/batch-catalogue.service.ts`

**Interfaces:**
- Consumes: `FilterBatchesDto.createdFrom`, `FilterBatchesDto.createdTo`, `FilterBatchesDto.orderBy` from Task 1.
- Produces: `findAll` now respects date range and orderBy; pagination metadata already existed and is unchanged.

- [ ] **Step 1: Read the current service file**

  Read `backend/src/batches/catalogue/batch-catalogue.service.ts` lines 1–200 to see current imports and `findAll`.

- [ ] **Step 2: Add `gte` and `lte` to the drizzle-orm import**

  The current import line is:
  ```ts
  import {
    and,
    asc,
    desc,
    eq,
    ilike,
    inArray,
    isNotNull,
    or,
    sql,
  } from "drizzle-orm";
  ```

  Replace it with:
  ```ts
  import {
    and,
    asc,
    desc,
    eq,
    gte,
    ilike,
    inArray,
    isNotNull,
    lte,
    or,
    sql,
  } from "drizzle-orm";
  ```

- [ ] **Step 3: Replace the hardcoded orderBy and add date-range conditions in findAll**

  Locate the block starting at `const conditions = [eq(batches.isDeleted, false)];` (around line 128). After the existing conditions block (and before the `const where = and(...conditions);` line), add the date-range and orderBy logic.

  Find this exact text (the end of the conditions block and start of the query):
  ```ts
      if (filters.instructorId) {
        const taught = await this.access.taughtBatchIds(filters.instructorId);
        if (taught.length === 0) {
          return { data: [], pagination: { page, limit, total: 0, totalPages: 0 } };
        }
        conditions.push(inArray(batches.batchId, taught));
      }

      const where = and(...conditions);

      const [rows, [{ count }]] = await Promise.all([
        this.db
          .select()
          .from(batches)
          .where(where)
          .orderBy(sql`${batches.startDate} DESC NULLS LAST`)
          .limit(limit)
          .offset(offset),
  ```

  Replace it with:
  ```ts
      if (filters.instructorId) {
        const taught = await this.access.taughtBatchIds(filters.instructorId);
        if (taught.length === 0) {
          return { data: [], pagination: { page, limit, total: 0, totalPages: 0 } };
        }
        conditions.push(inArray(batches.batchId, taught));
      }

      if (filters.createdFrom) {
        conditions.push(gte(batches.createdAt, new Date(filters.createdFrom)));
      }
      if (filters.createdTo) {
        conditions.push(
          lte(batches.createdAt, new Date(`${filters.createdTo}T23:59:59.999Z`)),
        );
      }

      const orderByClause =
        filters.orderBy === "oldest"
          ? asc(batches.createdAt)
          : filters.orderBy === "title_asc"
            ? asc(batches.title)
            : filters.orderBy === "title_desc"
              ? desc(batches.title)
              : filters.orderBy === "newest"
                ? desc(batches.createdAt)
                : sql`${batches.startDate} DESC NULLS LAST`;

      const where = and(...conditions);

      const [rows, [{ count }]] = await Promise.all([
        this.db
          .select()
          .from(batches)
          .where(where)
          .orderBy(orderByClause)
          .limit(limit)
          .offset(offset),
  ```

- [ ] **Step 4: Verify TypeScript compiles in the backend**

  Run from `D:\projects\groedu\backend`:
  ```
  npx tsc --noEmit
  ```
  Expected: exits 0.

- [ ] **Step 5: Commit**

  ```bash
  git add backend/src/batches/catalogue/batch-catalogue.service.ts
  git commit -m "feat(batches): apply createdFrom, createdTo, orderBy in findAll"
  ```

---

## Task 3 — Integration Tests

**Files:**
- Create: `backend/test/batch-list-pagination.int-spec.ts`

**Interfaces:**
- Consumes: `GET /batches` with query params `page`, `limit`, `deliveryMode`, `createdFrom`, `createdTo`, `orderBy` (from Tasks 1 and 2).
- Consumes factories: `createTestApp`, `authHeader`, `TestActor`, `createTestDatabase`, `truncateAll`, `TestDatabase`, `TestClock`, `createBatch`, `createUser`.

- [ ] **Step 1: Write the test file**

  Create `backend/test/batch-list-pagination.int-spec.ts`:

  ```ts
  import { INestApplication } from '@nestjs/common';
  import * as request from 'supertest';

  import { createTestApp, authHeader, TestActor } from './support/test-app';
  import {
    createTestDatabase,
    truncateAll,
    TestDatabase,
  } from './support/test-database';
  import { TestClock } from './support/test-clock';
  import { createBatch, createUser } from './support/factories';

  describe('GET /batches — pagination, filtering, sorting', () => {
    let database: TestDatabase;
    let app: INestApplication;
    const clock = new TestClock();
    let admin: TestActor;

    beforeAll(async () => {
      database = await createTestDatabase();
      app = await createTestApp(database, clock);
    });

    afterAll(async () => {
      if (app) await app.close();
      if (database) await database.destroy();
    });

    beforeEach(async () => {
      await truncateAll(database);
      clock.set('2026-08-24T10:00:00.000Z');
      admin = await createUser(database, 'PLATFORM_ADMIN');
    });

    describe('pagination', () => {
      it('returns page 1 and page 2 with different rows and correct total', async () => {
        for (let i = 0; i < 7; i++) {
          await createBatch(database, admin.userId);
        }

        const page1 = await request(app.getHttpServer())
          .get('/batches')
          .query({ page: 1, limit: 3 })
          .set(...authHeader(app, admin))
          .expect(200);

        expect(page1.body.data).toHaveLength(3);
        expect(page1.body.pagination.total).toBe(7);
        expect(page1.body.pagination.totalPages).toBe(3);

        const page2 = await request(app.getHttpServer())
          .get('/batches')
          .query({ page: 2, limit: 3 })
          .set(...authHeader(app, admin))
          .expect(200);

        expect(page2.body.data).toHaveLength(3);

        const page1Ids = page1.body.data.map((b: { batchId: string }) => b.batchId);
        const page2Ids = page2.body.data.map((b: { batchId: string }) => b.batchId);
        const overlap = page1Ids.filter((id: string) => page2Ids.includes(id));
        expect(overlap).toHaveLength(0);
      });

      it('returns the last partial page correctly', async () => {
        for (let i = 0; i < 5; i++) {
          await createBatch(database, admin.userId);
        }

        const page3 = await request(app.getHttpServer())
          .get('/batches')
          .query({ page: 3, limit: 2 })
          .set(...authHeader(app, admin))
          .expect(200);

        expect(page3.body.data).toHaveLength(1);
        expect(page3.body.pagination.total).toBe(5);
        expect(page3.body.pagination.totalPages).toBe(3);
      });
    });

    describe('deliveryMode filter', () => {
      it('returns only batches matching the deliveryMode', async () => {
        await createBatch(database, admin.userId, '0', { deliveryMode: 'LIVE' });
        await createBatch(database, admin.userId, '0', { deliveryMode: 'LIVE' });
        await createBatch(database, admin.userId, '0', { deliveryMode: 'RECORDED' });
        await createBatch(database, admin.userId, '0', { deliveryMode: 'HYBRID' });

        const res = await request(app.getHttpServer())
          .get('/batches')
          .query({ deliveryMode: 'LIVE' })
          .set(...authHeader(app, admin))
          .expect(200);

        expect(res.body.pagination.total).toBe(2);
        res.body.data.forEach((b: { deliveryMode: string }) => {
          expect(b.deliveryMode).toBe('LIVE');
        });
      });
    });

    describe('createdFrom / createdTo filter', () => {
      it('narrows results to batches created within the date range', async () => {
        await createBatch(database, admin.userId, '0', {
          createdAt: new Date('2025-03-01T08:00:00.000Z'),
        });
        await createBatch(database, admin.userId, '0', {
          createdAt: new Date('2025-06-15T08:00:00.000Z'),
        });
        await createBatch(database, admin.userId, '0', {
          createdAt: new Date('2025-09-20T08:00:00.000Z'),
        });

        const res = await request(app.getHttpServer())
          .get('/batches')
          .query({ createdFrom: '2025-06-01', createdTo: '2025-08-31' })
          .set(...authHeader(app, admin))
          .expect(200);

        expect(res.body.pagination.total).toBe(1);
        expect(res.body.data[0].createdAt).toContain('2025-06-15');
      });

      it('includes a batch created exactly on the boundary dates', async () => {
        await createBatch(database, admin.userId, '0', {
          createdAt: new Date('2025-07-01T00:00:00.000Z'),
        });
        await createBatch(database, admin.userId, '0', {
          createdAt: new Date('2025-07-31T23:59:59.000Z'),
        });

        const res = await request(app.getHttpServer())
          .get('/batches')
          .query({ createdFrom: '2025-07-01', createdTo: '2025-07-31' })
          .set(...authHeader(app, admin))
          .expect(200);

        expect(res.body.pagination.total).toBe(2);
      });
    });

    describe('orderBy', () => {
      it('newest returns batches in descending createdAt order', async () => {
        await createBatch(database, admin.userId, '0', {
          createdAt: new Date('2025-01-01T00:00:00.000Z'),
        });
        await createBatch(database, admin.userId, '0', {
          createdAt: new Date('2025-06-01T00:00:00.000Z'),
        });
        await createBatch(database, admin.userId, '0', {
          createdAt: new Date('2025-12-01T00:00:00.000Z'),
        });

        const res = await request(app.getHttpServer())
          .get('/batches')
          .query({ orderBy: 'newest' })
          .set(...authHeader(app, admin))
          .expect(200);

        const dates = res.body.data.map((b: { createdAt: string }) => new Date(b.createdAt).getTime());
        for (let i = 1; i < dates.length; i++) {
          expect(dates[i - 1]).toBeGreaterThanOrEqual(dates[i]);
        }
      });

      it('oldest returns batches in ascending createdAt order', async () => {
        await createBatch(database, admin.userId, '0', {
          createdAt: new Date('2025-12-01T00:00:00.000Z'),
        });
        await createBatch(database, admin.userId, '0', {
          createdAt: new Date('2025-01-01T00:00:00.000Z'),
        });
        await createBatch(database, admin.userId, '0', {
          createdAt: new Date('2025-06-01T00:00:00.000Z'),
        });

        const res = await request(app.getHttpServer())
          .get('/batches')
          .query({ orderBy: 'oldest' })
          .set(...authHeader(app, admin))
          .expect(200);

        const dates = res.body.data.map((b: { createdAt: string }) => new Date(b.createdAt).getTime());
        for (let i = 1; i < dates.length; i++) {
          expect(dates[i - 1]).toBeLessThanOrEqual(dates[i]);
        }
      });

      it('title_asc returns batches in ascending title order', async () => {
        await createBatch(database, admin.userId, '0', { title: 'Zebra course' });
        await createBatch(database, admin.userId, '0', { title: 'Aardvark course' });
        await createBatch(database, admin.userId, '0', { title: 'Meerkat course' });

        const res = await request(app.getHttpServer())
          .get('/batches')
          .query({ orderBy: 'title_asc' })
          .set(...authHeader(app, admin))
          .expect(200);

        const titles = res.body.data.map((b: { title: string }) => b.title);
        for (let i = 1; i < titles.length; i++) {
          expect(titles[i - 1].localeCompare(titles[i])).toBeLessThanOrEqual(0);
        }
      });

      it('title_desc returns batches in descending title order', async () => {
        await createBatch(database, admin.userId, '0', { title: 'Zebra course' });
        await createBatch(database, admin.userId, '0', { title: 'Aardvark course' });
        await createBatch(database, admin.userId, '0', { title: 'Meerkat course' });

        const res = await request(app.getHttpServer())
          .get('/batches')
          .query({ orderBy: 'title_desc' })
          .set(...authHeader(app, admin))
          .expect(200);

        const titles = res.body.data.map((b: { title: string }) => b.title);
        for (let i = 1; i < titles.length; i++) {
          expect(titles[i - 1].localeCompare(titles[i])).toBeGreaterThanOrEqual(0);
        }
      });
    });
  });
  ```

- [ ] **Step 2: Run the tests and confirm they pass**

  From `D:\projects\groedu\backend`:
  ```
  npx jest --config jest.integration.config.js test/batch-list-pagination.int-spec.ts --runInBand
  ```
  Expected: all 8 tests pass.

- [ ] **Step 3: Prove non-vacuousness — break the pagination implementation and watch a test fail**

  In `batch-catalogue.service.ts`, temporarily change the `offset` line to:
  ```ts
  // TEMP — make offset always 0 to simulate a bug
  const brokenOffset = 0;
  ```
  And use `brokenOffset` in the query instead of `offset`. Re-run:
  ```
  npx jest --config jest.integration.config.js test/batch-list-pagination.int-spec.ts --runInBand
  ```
  Expected: the "returns page 1 and page 2 with different rows" test fails with a message like "Expected: 0 (overlap), Received: 3".

  Restore `offset` to its correct value and re-run. Confirm all tests pass again.

  Also break the sort: comment out the `filters.orderBy === "title_asc"` branch so `title_asc` falls through to the default. Re-run. Expected: "title_asc returns batches in ascending title order" fails. Restore and re-run — all pass.

- [ ] **Step 4: Commit**

  ```bash
  git add backend/test/batch-list-pagination.int-spec.ts
  git commit -m "test(batches): add pagination, filter, and sort integration tests"
  ```

---

## Task 4 — Extend BatchFilters Type (Frontend)

**Files:**
- Modify: `frontend/admin/src/features/batches/types/index.ts`

**Interfaces:**
- Produces: updated `BatchFilters` interface with `deliveryMode`, `createdFrom`, `createdTo`, `orderBy` — consumed by Task 5.

- [ ] **Step 1: Read the types file**

  Read `frontend/admin/src/features/batches/types/index.ts`.

- [ ] **Step 2: Extend BatchFilters**

  Find this block:
  ```ts
  export interface BatchFilters {
    search?: string;
    status?: BatchStatus;
    targetExam?: string;
    categoryId?: string;
    reviewState?: CourseReviewState;
    isActive?: boolean;
    page?: number;
    limit?: number;
  }
  ```

  Replace it with:
  ```ts
  export type BatchOrderBy = "newest" | "oldest" | "title_asc" | "title_desc";

  export interface BatchFilters {
    search?: string;
    status?: BatchStatus;
    targetExam?: string;
    categoryId?: string;
    deliveryMode?: BatchDeliveryMode;
    reviewState?: CourseReviewState;
    isActive?: boolean;
    page?: number;
    limit?: number;
    createdFrom?: string;
    createdTo?: string;
    orderBy?: BatchOrderBy;
  }
  ```

- [ ] **Step 3: Verify frontend TypeScript compiles**

  From `D:\projects\groedu\frontend\admin`:
  ```
  npx tsc --noEmit
  ```
  If you see `tsconfig.tsbuildinfo`-related noise, delete that file and rerun. Expected: exits 0. Do NOT run `next build`.

- [ ] **Step 4: Commit**

  ```bash
  git add frontend/admin/src/features/batches/types/index.ts
  git commit -m "feat(batches/types): add deliveryMode, createdFrom, createdTo, orderBy to BatchFilters"
  ```

---

## Task 5 — Rewrite AdminCoursesPage with Server-Side Pagination

**Files:**
- Modify: `frontend/admin/src/app/(authenticated)/admin/courses/page.tsx`

**Interfaces:**
- Consumes: `BatchFilters.deliveryMode`, `BatchFilters.createdFrom`, `BatchFilters.createdTo`, `BatchFilters.orderBy`, `BatchFilters.page`, `BatchFilters.limit` (Task 4).
- Consumes: `BatchesResponse.pagination.totalPages`, `BatchesResponse.pagination.page` (already typed in `types/index.ts`).
- Consumes: `useDebounce` from `@/hooks/use-debounce`.

- [ ] **Step 1: Read the current page file**

  Read `frontend/admin/src/app/(authenticated)/admin/courses/page.tsx`.

- [ ] **Step 2: Replace the page with the server-driven version**

  Replace the entire file with:

  ```ts
  "use client";

  import Link from "next/link";
  import { useEffect, useState } from "react";
  import {
    BookOpen,
    Eye,
    MoreHorizontal,
    Pencil,
    Plus,
    Power,
    PowerOff,
    Radio,
    Send,
    Undo2,
    Upload,
  } from "lucide-react";

  import { PageLayout } from "@/components/layout/page-layout";
  import { PageFilters } from "@/components/layout/page-filters";
  import { Button } from "@/components/ui/button";
  import { Badge } from "@/components/ui/badge";
  import { DatePicker, formatDateOnly, parseDateOnly } from "@/components/ui/date-picker";
  import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
  } from "@/components/ui/table";
  import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
  } from "@/components/ui/dropdown-menu";
  import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
  } from "@/components/ui/select";
  import { DataTableSkeleton } from "@/components/ui/data-table-skeleton";
  import { EmptyState } from "@/components/ui/empty-state";
  import { ConfirmDialog } from "@/components/ui/confirm-dialog";
  import { cn } from "@/lib/utils";
  import { useDebounce } from "@/hooks/use-debounce";
  import { useBatches } from "@/features/batches/hooks/use-batches";
  import type {
    Batch,
    BatchDeliveryMode,
    BatchOrderBy,
    BatchStatus,
    CourseReviewState,
  } from "@/features/batches/types";
  import {
    LiveStateBadge,
    ReviewStateBadge,
  } from "@/features/course-review/components/review-state-badge";
  import { SubmitForReviewDialog } from "@/features/course-review/components/submit-for-review-dialog";
  import {
    usePublishCourse,
    useReviewQueue,
    useSetCourseActive,
    useUnpublishCourse,
    useWithdrawReview,
  } from "@/features/course-review/hooks/use-course-review";
  import { useAuthStore } from "@/lib/store/auth-store";

  const STATUS_TONE: Record<BatchStatus, string> = {
    DRAFT: "bg-muted-foreground",
    UPCOMING: "bg-primary",
    ONGOING: "bg-foreground",
    COMPLETED: "bg-primary/70",
    ARCHIVED: "bg-muted-foreground/50",
  };

  function formatDate(iso: string | null): string {
    if (!iso) return "—";
    return new Date(iso).toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  const DELIVERY_LABEL: Record<BatchDeliveryMode, string> = {
    RECORDED: "Recorded",
    LIVE: "Live cohort",
    HYBRID: "Hybrid",
  };

  type PendingAction =
    | { kind: "publish"; course: Batch }
    | { kind: "unpublish"; course: Batch }
    | { kind: "deactivate"; course: Batch }
    | { kind: "activate"; course: Batch }
    | { kind: "withdraw"; course: Batch };

  const PAGE_LIMIT = 20;

  export default function AdminCoursesPage() {
    const { user } = useAuthStore();
    const isAdmin = user?.role === "PLATFORM_ADMIN";

    const [search, setSearch] = useState("");
    const debouncedSearch = useDebounce(search, 400);
    const [status, setStatus] = useState<BatchStatus | "ALL">("ALL");
    const [reviewState, setReviewState] = useState<CourseReviewState | "ALL">("ALL");
    const [delivery, setDelivery] = useState<BatchDeliveryMode | "ALL">("ALL");
    const [orderBy, setOrderBy] = useState<BatchOrderBy>("newest");
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");
    const [page, setPage] = useState(1);
    const [submitting, setSubmitting] = useState<Batch | null>(null);
    const [pending, setPending] = useState<PendingAction | null>(null);

    useEffect(() => {
      const requested = new URLSearchParams(window.location.search).get("delivery");
      if (
        requested === "LIVE" ||
        requested === "HYBRID" ||
        requested === "RECORDED"
      ) {
        setDelivery(requested);
      }
    }, []);

    const { data, isLoading, isFetching } = useBatches({
      search: debouncedSearch || undefined,
      status: status === "ALL" ? undefined : status,
      reviewState: reviewState === "ALL" ? undefined : reviewState,
      deliveryMode: delivery === "ALL" ? undefined : delivery,
      createdFrom: dateFrom || undefined,
      createdTo: dateTo || undefined,
      orderBy,
      page,
      limit: PAGE_LIMIT,
    });

    const { data: queue } = useReviewQueue(false);

    const publish = usePublishCourse();
    const unpublish = useUnpublishCourse();
    const setActive = useSetCourseActive();
    const withdraw = useWithdrawReview();

    const items = data?.data ?? [];
    const totalPages = data?.pagination?.totalPages ?? 1;
    const currentPage = data?.pagination?.page ?? 1;
    const totalItems = data?.pagination?.total ?? 0;

    const awaitingReview = queue?.length ?? 0;
    const activeFilterCount = [
      status !== "ALL",
      reviewState !== "ALL",
      delivery !== "ALL",
      orderBy !== "newest",
      Boolean(dateFrom),
      Boolean(dateTo),
    ].filter(Boolean).length;

    function resetPage() {
      setPage(1);
    }

    function runPending() {
      if (!pending) return;
      const id = pending.course.batchId;
      if (pending.kind === "publish") publish.mutate(id);
      if (pending.kind === "unpublish") unpublish.mutate(id);
      if (pending.kind === "activate") setActive.mutate({ batchId: id, isActive: true });
      if (pending.kind === "deactivate") setActive.mutate({ batchId: id, isActive: false });
      if (pending.kind === "withdraw") withdraw.mutate({ batchId: id });
      setPending(null);
    }

    const confirmCopy: Record<
      PendingAction["kind"],
      { title: string; description: string; destructive: boolean }
    > = {
      publish: {
        title: "Publish this course?",
        description:
          "It will appear in the public catalogue and students will be able to enrol.",
        destructive: false,
      },
      unpublish: {
        title: "Take this course off the catalogue?",
        description:
          "New students will not find it. Students already enrolled keep their access. The course also becomes inactive.",
        destructive: true,
      },
      activate: {
        title: "Make this course active?",
        description: "It will show in the catalogue again.",
        destructive: false,
      },
      deactivate: {
        title: "Make this course inactive?",
        description:
          "It stays published but is hidden from the catalogue. Enrolled students keep their access.",
        destructive: true,
      },
      withdraw: {
        title: "Pull this course out of review?",
        description:
          "It goes back to draft and drops off the reviewer's queue. You can send it again later.",
        destructive: false,
      },
    };

    return (
      <PageLayout
        header="Courses"
        description="Review state and catalogue status."
        actions={
          <div className="flex items-center gap-2">
            {awaitingReview > 0 && (
              <Button asChild size="sm" variant="outline" className="gap-1.5">
                <Link href="/admin/courses/review">
                  <Eye className="size-3.5" />
                  Review queue
                  <Badge className="ml-1 bg-primary px-1.5 text-[10px] text-primary-foreground hover:bg-primary">
                    {awaitingReview}
                  </Badge>
                </Link>
              </Button>
            )}
            <Button asChild size="sm" className="gap-1.5">
              <Link href="/admin/courses/new">
                <Plus className="size-3.5" />
                New course
              </Link>
            </Button>
          </div>
        }
        filters={
          <PageFilters
            search={search}
            onSearchChange={(v) => { setSearch(v); resetPage(); }}
            searchPlaceholder="Search courses…"
            activeCount={activeFilterCount}
          >
            <Select
              value={status}
              onValueChange={(v) => { setStatus(v as BatchStatus | "ALL"); resetPage(); }}
            >
              <SelectTrigger className="h-8 w-full text-xs">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Any status</SelectItem>
                <SelectItem value="DRAFT">Draft</SelectItem>
                <SelectItem value="UPCOMING">Upcoming</SelectItem>
                <SelectItem value="ONGOING">Ongoing</SelectItem>
                <SelectItem value="COMPLETED">Completed</SelectItem>
                <SelectItem value="ARCHIVED">Archived</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={reviewState}
              onValueChange={(v) => { setReviewState(v as CourseReviewState | "ALL"); resetPage(); }}
            >
              <SelectTrigger className="h-8 w-full text-xs">
                <SelectValue placeholder="Review" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Any review state</SelectItem>
                <SelectItem value="DRAFT">Draft</SelectItem>
                <SelectItem value="PENDING_REVIEW">In review</SelectItem>
                <SelectItem value="CHANGES_REQUESTED">Changes requested</SelectItem>
                <SelectItem value="APPROVED">Approved</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={delivery}
              onValueChange={(v) => { setDelivery(v as BatchDeliveryMode | "ALL"); resetPage(); }}
            >
              <SelectTrigger className="h-8 w-full text-xs">
                <SelectValue placeholder="Delivery" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Any delivery</SelectItem>
                <SelectItem value="RECORDED">Recorded, self-paced</SelectItem>
                <SelectItem value="LIVE">Live cohort</SelectItem>
                <SelectItem value="HYBRID">Hybrid</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={orderBy}
              onValueChange={(v) => { setOrderBy(v as BatchOrderBy); resetPage(); }}
            >
              <SelectTrigger className="h-8 w-full text-xs">
                <SelectValue placeholder="Order by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest first</SelectItem>
                <SelectItem value="oldest">Oldest first</SelectItem>
                <SelectItem value="title_asc">Title A–Z</SelectItem>
                <SelectItem value="title_desc">Title Z–A</SelectItem>
              </SelectContent>
            </Select>
            <DatePicker
              value={parseDateOnly(dateFrom)}
              onChange={(date) => { setDateFrom(date ? formatDateOnly(date) : ""); resetPage(); }}
              placeholder="Created from"
              className="h-8 text-xs"
            />
            <DatePicker
              value={parseDateOnly(dateTo)}
              onChange={(date) => { setDateTo(date ? formatDateOnly(date) : ""); resetPage(); }}
              placeholder="Created to"
              className="h-8 text-xs"
            />
          </PageFilters>
        }
      >
        {isLoading ? (
          <DataTableSkeleton columnCount={6} rowCount={6} />
        ) : items.length === 0 ? (
          <EmptyState
            title="No courses match this view"
            description="Change the filters, or create a course to get started."
            icon={<BookOpen className="h-12 w-12" />}
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <div
              className={cn(
                "overflow-x-auto",
                isFetching && "pointer-events-none opacity-50",
              )}
            >
              <Table>
                <TableHeader>
                  <TableRow className="border-b-border/70">
                    <TableHead>Course</TableHead>
                    <TableHead>Review</TableHead>
                    <TableHead>Availability</TableHead>
                    <TableHead className="hidden md:table-cell">Schedule</TableHead>
                    <TableHead className="hidden lg:table-cell">Published</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((course) => {
                    const published = !!course.publishedAt;
                    return (
                      <TableRow
                        key={course.batchId}
                        className="border-b-border/60 transition-colors hover:bg-muted/40"
                      >
                        <TableCell>
                          <Link
                            href={`/admin/courses/${course.batchId}/edit`}
                            className="font-medium hover:underline"
                          >
                            {course.title}
                          </Link>
                          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <span>{DELIVERY_LABEL[course.deliveryMode]}</span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">
                              {course.targetExam ?? course.language}
                            </span>
                          </p>
                        </TableCell>
                        <TableCell>
                          <ReviewStateBadge state={course.reviewState} />
                          {course.reviewState === "CHANGES_REQUESTED" &&
                            course.reviewNotes && (
                              <p className="mt-1 max-w-[240px] truncate text-xs text-muted-foreground">
                                {course.reviewNotes}
                              </p>
                            )}
                        </TableCell>
                        <TableCell>
                          <LiveStateBadge
                            publishedAt={course.publishedAt}
                            isActive={course.isActive}
                          />
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          <span
                            className={`inline-block size-2 rounded-full ${STATUS_TONE[course.status]} mr-1.5 align-middle`}
                            aria-hidden="true"
                          />
                          <span className="text-xs capitalize">
                            {course.status.toLowerCase()}
                          </span>
                        </TableCell>
                        <TableCell className="hidden text-xs text-muted-foreground lg:table-cell">
                          {formatDate(course.publishedAt)}
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="size-8"
                                aria-label={`Actions for ${course.title}`}
                              >
                                <MoreHorizontal className="size-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-56">
                              <DropdownMenuItem asChild>
                                <Link href={`/admin/courses/${course.batchId}/edit`}>
                                  <Pencil className="mr-2 size-3.5" />
                                  Edit course
                                </Link>
                              </DropdownMenuItem>

                              {course.deliveryMode !== "RECORDED" && (
                                <DropdownMenuItem asChild>
                                  <Link href={`/admin/batches/${course.batchId}`}>
                                    <Radio className="mr-2 size-3.5" />
                                    Run the batch
                                  </Link>
                                </DropdownMenuItem>
                              )}

                              {course.reviewState === "PENDING_REVIEW" ? (
                                <>
                                  <DropdownMenuItem asChild>
                                    <Link href={`/admin/courses/review/${course.batchId}`}>
                                      <Eye className="mr-2 size-3.5" />
                                      Open review
                                    </Link>
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => setPending({ kind: "withdraw", course })}
                                  >
                                    <Undo2 className="mr-2 size-3.5" />
                                    Withdraw from review
                                  </DropdownMenuItem>
                                </>
                              ) : (
                                <DropdownMenuItem onClick={() => setSubmitting(course)}>
                                  <Send className="mr-2 size-3.5" />
                                  Send for review
                                </DropdownMenuItem>
                              )}

                              {isAdmin && (
                                <>
                                  <DropdownMenuSeparator />
                                  {!published ? (
                                    <DropdownMenuItem
                                      disabled={course.reviewState !== "APPROVED"}
                                      onClick={() => setPending({ kind: "publish", course })}
                                    >
                                      <Upload className="mr-2 size-3.5" />
                                      {course.reviewState === "APPROVED"
                                        ? "Publish"
                                        : "Publish (needs approval)"}
                                    </DropdownMenuItem>
                                  ) : (
                                    <>
                                      {course.isActive ? (
                                        <DropdownMenuItem
                                          onClick={() => setPending({ kind: "deactivate", course })}
                                        >
                                          <PowerOff className="mr-2 size-3.5" />
                                          Make inactive
                                        </DropdownMenuItem>
                                      ) : (
                                        <DropdownMenuItem
                                          onClick={() => setPending({ kind: "activate", course })}
                                        >
                                          <Power className="mr-2 size-3.5" />
                                          Make active
                                        </DropdownMenuItem>
                                      )}
                                      <DropdownMenuItem
                                        onClick={() => setPending({ kind: "unpublish", course })}
                                      >
                                        <Undo2 className="mr-2 size-3.5" />
                                        Unpublish
                                      </DropdownMenuItem>
                                    </>
                                  )}
                                </>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {totalPages > 1 ? (
              <div className="flex items-center justify-between border-t border-border px-4 py-3">
                <p className="text-xs text-muted-foreground">
                  <span className="text-foreground">{totalItems}</span> courses
                  {" · "}page{" "}
                  <span className="text-foreground">{currentPage}</span> of{" "}
                  <span className="text-foreground">{totalPages}</span>
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1 || isFetching}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages || isFetching}
                  >
                    Next
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        )}

        <SubmitForReviewDialog
          course={submitting}
          onClose={() => setSubmitting(null)}
        />

        <ConfirmDialog
          open={pending !== null}
          onOpenChange={(open) => !open && setPending(null)}
          title={pending ? confirmCopy[pending.kind].title : ""}
          description={pending ? confirmCopy[pending.kind].description : ""}
          confirmText={
            pending?.kind === "publish"
              ? "Publish"
              : pending?.kind === "activate"
                ? "Activate"
                : "Confirm"
          }
          variant={
            pending && confirmCopy[pending.kind].destructive
              ? "destructive"
              : "default"
          }
          onConfirm={runPending}
        />
      </PageLayout>
    );
  }
  ```

- [ ] **Step 3: Verify frontend TypeScript compiles**

  From `D:\projects\groedu\frontend\admin`:
  ```
  npx tsc --noEmit
  ```
  If you see incremental build noise, delete `tsconfig.tsbuildinfo` and rerun. Expected: exits 0.

- [ ] **Step 4: Verify git status shows only the right files**

  Run:
  ```
  git status --porcelain
  ```
  Expected output should only show the five files listed in the File Map at the top of this plan, plus the plan file itself. No unrelated files.

- [ ] **Step 5: Commit**

  ```bash
  git add frontend/admin/src/app/(authenticated)/admin/courses/page.tsx
  git commit -m "feat(admin/courses): server-side pagination, filtering, and sorting"
  ```

---

## Self-Review Checklist

- **Spec coverage**
  - [x] Pagination — Task 5 adds `page` state, Previous/Next controls, passes `page`/`limit` to `useBatches`.
  - [x] `deliveryMode` moved server-side — Task 4 adds it to `BatchFilters`, Task 5 passes it; DTO already had it.
  - [x] `createdFrom`/`createdTo` added to backend — Tasks 1 and 2.
  - [x] Sort parameter added to backend — Tasks 1 and 2.
  - [x] `?delivery=` URL parameter preserved — the `useEffect` in Task 5 still reads it and calls `setDelivery`.
  - [x] Reset to page 1 on filter change — every `onValueChange` and `onChange` calls `resetPage()` in Task 5.
  - [x] Debounce on search — Task 5 uses `useDebounce(search, 400)`.
  - [x] Integration tests — Task 3, 8 test cases.
  - [x] Non-vacuousness proof — Task 3, Step 3 breaks implementation and confirms failures.
  - [x] Backend `tsc --noEmit` — Task 1 Step 3, Task 2 Step 4.
  - [x] Frontend `tsc --noEmit` — Task 4 Step 3, Task 5 Step 3.
  - [x] `git status` clean — Task 5 Step 4.

- **No placeholders** — all code blocks are complete.

- **Type consistency** — `BatchOrderBy` is defined in Task 4 and imported in Task 5; `BatchFilters.deliveryMode`, `.createdFrom`, `.createdTo`, `.orderBy` defined in Task 4 and used in Task 5; `filters.createdFrom`/`filters.createdTo`/`filters.orderBy` in Tasks 1 and 2 match exactly.

- **Drizzle null-equality trap** — not applicable here; none of the new conditions use `eq(col, null)`.

- **NULLS FIRST/LAST** — `createdAt` and `title` columns are `NOT NULL` so no null-placement risk. The default `startDate DESC NULLS LAST` branch is preserved for other callers.

- **`@IsEnum` on orderBy** — validated with the exported `BATCH_ORDER_BY_VALUES` tuple; no raw string interpolated into SQL.
