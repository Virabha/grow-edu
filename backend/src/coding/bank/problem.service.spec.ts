import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { CLOCK, SystemClock } from "../../common/clock";
import { DATABASE_CONNECTION } from "../../database/database.module";
import { SettingsService } from "../../settings/settings.service";
import { ProblemService } from "./problem.service";

type SelectChain = {
  from: (...a: unknown[]) => SelectChain;
  where: (...a: unknown[]) => SelectChain;
  orderBy: (...a: unknown[]) => SelectChain;
  then: (
    onfulfilled?: ((v: unknown[]) => unknown) | null,
    onrejected?: ((r: unknown) => unknown) | null,
  ) => Promise<unknown>;
};

function selectChain(rows: unknown[]): SelectChain {
  const c: SelectChain = {
    from: () => c,
    where: () => c,
    orderBy: () => c,
    then: (ok, fail) =>
      Promise.resolve(rows).then(ok ?? undefined, fail ?? undefined),
  };
  return c;
}

type UpdateChain = {
  set: (...a: unknown[]) => UpdateChain;
  where: (...a: unknown[]) => UpdateChain;
  returning: () => Promise<unknown[]>;
};

function updateChain(rows: unknown[]): UpdateChain {
  const c: UpdateChain = {
    set: () => c,
    where: () => c,
    returning: () => Promise.resolve(rows),
  };
  return c;
}

const PROBLEM_ID = "prob-001";
const INSTRUCTOR_A = "instructor-a";
const INSTRUCTOR_B = "instructor-b";
const ADMIN_USER = "admin-000";

function makeProblemRow(overrides: Record<string, unknown> = {}) {
  return {
    problemId: PROBLEM_ID,
    kind: "ALGORITHMIC",
    title: "A Test Problem",
    slug: "a-test-problem",
    topicId: null,
    difficulty: 1,
    status: "DRAFT",
    createdBy: INSTRUCTOR_A,
    isDeleted: false,
    statement: [],
    statementRich: null,
    constraintsText: [],
    constraintsRich: null,
    validatedAt: null,
    publishedAt: null,
    createdAt: new Date("2025-01-01"),
    updatedAt: new Date("2025-01-01"),
    ...overrides,
  };
}

async function buildService(
  selectQueues: unknown[][],
  updateRows: unknown[] = [],
  supportedLanguages = "",
) {
  let selectCallIdx = 0;
  const db = {
    select: jest
      .fn()
      .mockImplementation(() => selectChain(selectQueues[selectCallIdx++] ?? [])),
    update: jest.fn().mockReturnValue(updateChain(updateRows)),
    insert: jest.fn(),
  };

  const settingsStub = {
    getGroup: jest.fn().mockResolvedValue({
      values: {
        supportedLanguages,
        defaultTimeLimitMs: "2000",
        defaultMemoryLimitMb: "256",
      },
    }),
  };

  const moduleRef = await Test.createTestingModule({
    providers: [
      ProblemService,
      { provide: DATABASE_CONNECTION, useValue: db },
      { provide: SettingsService, useValue: settingsStub },
      { provide: CLOCK, useValue: new SystemClock() },
    ],
  }).compile();

  return moduleRef.get(ProblemService);
}

describe("ProblemService — read authorization", () => {
  it("allows an instructor to read their own problem", async () => {
    const row = makeProblemRow({ createdBy: INSTRUCTOR_A });
    const service = await buildService([
      [row],
      [],
      [],
      [],
      [],
    ]);
    const result = await service.read(
      PROBLEM_ID,
      { isAdmin: false, userId: INSTRUCTOR_A },
      true,
    );
    expect(result.problemId).toBe(PROBLEM_ID);
  });

  it("throws NotFoundException when instructor reads another instructor's problem", async () => {
    const row = makeProblemRow({ createdBy: INSTRUCTOR_A });
    const service = await buildService([[row]]);
    await expect(
      service.read(PROBLEM_ID, { isAdmin: false, userId: INSTRUCTOR_B }, true),
    ).rejects.toThrow(NotFoundException);
  });

  it("does not throw ForbiddenException (must be 404 to avoid confirming existence)", async () => {
    const row = makeProblemRow({ createdBy: INSTRUCTOR_A });
    const service = await buildService([[row]]);
    await expect(
      service.read(PROBLEM_ID, { isAdmin: false, userId: INSTRUCTOR_B }, true),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      service.read(PROBLEM_ID, { isAdmin: false, userId: INSTRUCTOR_B }, true),
    ).rejects.not.toBeInstanceOf(ForbiddenException);
  });

  it("allows a platform admin to read another instructor's problem", async () => {
    const row = makeProblemRow({ createdBy: INSTRUCTOR_A });
    const service = await buildService([[row], [], [], [], []]);
    const result = await service.read(
      PROBLEM_ID,
      { isAdmin: true, userId: ADMIN_USER },
      true,
    );
    expect(result.problemId).toBe(PROBLEM_ID);
  });

  it("throws NotFoundException for a student viewing an unpublished problem", async () => {
    const row = makeProblemRow({ status: "DRAFT" });
    const service = await buildService([[row]]);
    await expect(
      service.read(PROBLEM_ID, { isAdmin: false, userId: "student-1" }, false),
    ).rejects.toThrow(NotFoundException);
  });

  it("allows a student to read a published problem", async () => {
    const row = makeProblemRow({ status: "PUBLISHED" });
    const service = await buildService([[row], [], [], []]);
    const result = await service.read(
      PROBLEM_ID,
      { isAdmin: false, userId: "student-1" },
      false,
    );
    expect(result.problemId).toBe(PROBLEM_ID);
  });
});

describe("ProblemService — update authorization", () => {
  it("forbids an instructor from updating another instructor's problem", async () => {
    const row = makeProblemRow({ createdBy: INSTRUCTOR_A });
    const service = await buildService([[row]]);
    await expect(
      service.update(
        PROBLEM_ID,
        { title: "Hijacked" },
        undefined,
        undefined,
        { isAdmin: false, userId: INSTRUCTOR_B },
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it("allows an instructor to update their own problem", async () => {
    const row = makeProblemRow({ createdBy: INSTRUCTOR_A });
    const updated = makeProblemRow({ title: "New Title" });
    const service = await buildService([[row]], [updated]);
    const result = await service.update(
      PROBLEM_ID,
      { title: "New Title" },
      undefined,
      undefined,
      { isAdmin: false, userId: INSTRUCTOR_A },
    );
    expect(result).toMatchObject({ title: "New Title" });
  });

  it("allows a platform admin to update any instructor's problem", async () => {
    const row = makeProblemRow({ createdBy: INSTRUCTOR_A });
    const updated = makeProblemRow({ title: "Admin Updated" });
    const service = await buildService([[row]], [updated]);
    const result = await service.update(
      PROBLEM_ID,
      { title: "Admin Updated" },
      undefined,
      undefined,
      { isAdmin: true, userId: ADMIN_USER },
    );
    expect(result).toMatchObject({ title: "Admin Updated" });
  });
});

describe("ProblemService — publish authorization", () => {
  it("forbids an instructor from publishing another instructor's problem", async () => {
    const row = makeProblemRow({
      createdBy: INSTRUCTOR_A,
      status: "VALIDATED",
      validatedAt: new Date(),
    });
    const service = await buildService([[row]]);
    await expect(
      service.publish(PROBLEM_ID, { isAdmin: false, userId: INSTRUCTOR_B }),
    ).rejects.toThrow(ForbiddenException);
  });

  it("allows an instructor to publish their own validated problem", async () => {
    const row = makeProblemRow({
      createdBy: INSTRUCTOR_A,
      status: "VALIDATED",
      validatedAt: new Date(),
    });
    const editorialRow = { editorialId: "ed-1", problemId: PROBLEM_ID };
    const published = makeProblemRow({ status: "PUBLISHED" });
    const service = await buildService([[row], [editorialRow]], [published]);
    const result = await service.publish(PROBLEM_ID, {
      isAdmin: false,
      userId: INSTRUCTOR_A,
    });
    expect(result).toMatchObject({ status: "PUBLISHED" });
  });

  it("allows a platform admin to publish any problem", async () => {
    const row = makeProblemRow({
      createdBy: INSTRUCTOR_A,
      status: "VALIDATED",
      validatedAt: new Date(),
    });
    const editorialRow = { editorialId: "ed-1", problemId: PROBLEM_ID };
    const published = makeProblemRow({ status: "PUBLISHED" });
    const service = await buildService([[row], [editorialRow]], [published]);
    const result = await service.publish(PROBLEM_ID, {
      isAdmin: true,
      userId: ADMIN_USER,
    });
    expect(result).toMatchObject({ status: "PUBLISHED" });
  });
});

describe("ProblemService — starter code must match the stdin/stdout judge", () => {
  const owner = { isAdmin: false, userId: INSTRUCTOR_A };

  it("rejects a signature-only starter that the judge would never call", async () => {
    const row = makeProblemRow({ createdBy: INSTRUCTOR_A });
    const service = await buildService([[row]], [], "python|Python 3");
    await expect(
      service.upsertLanguage(
        PROBLEM_ID,
        {
          language: "python",
          starterCode: "def solve(a, b):\n    pass\n",
        } as never,
        owner,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it("rejects a signature-only starter from a platform admin too", async () => {
    const row = makeProblemRow({ createdBy: INSTRUCTOR_A });
    const service = await buildService([[row]], [], "javascript|JavaScript");
    await expect(
      service.upsertLanguage(
        PROBLEM_ID,
        {
          language: "javascript",
          starterCode: "function solve(a, b) {\n  return 0;\n}\n",
        } as never,
        { isAdmin: true, userId: ADMIN_USER },
      ),
    ).rejects.toThrow(BadRequestException);
  });
});
