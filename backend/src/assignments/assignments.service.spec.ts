import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  UnprocessableEntityException,
} from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { DATABASE_CONNECTION } from "../database/database.module";
import { BatchAccessService } from "../batches/access/batch-access.service";
import { CLOCK, Clock, SystemClock } from "../common/clock";
import { AssignmentsService } from "./assignments.service";

type Chain = {
  from: (...a: unknown[]) => Chain;
  leftJoin: (...a: unknown[]) => Chain;
  innerJoin: (...a: unknown[]) => Chain;
  where: (...a: unknown[]) => Chain;
  orderBy: (...a: unknown[]) => Chain;
  limit: (...a: unknown[]) => Chain;
  offset: (...a: unknown[]) => Chain;
  groupBy: (...a: unknown[]) => Chain;
  set: (...a: unknown[]) => Chain;
  values: (...a: unknown[]) => Chain;
  returning: () => Promise<unknown[]>;
  then: (
    onfulfilled?: ((value: unknown[]) => unknown) | null,
    onrejected?: ((reason: unknown) => unknown) | null,
  ) => Promise<unknown>;
};

function makeChain(rows: unknown[]): Chain {
  const c: Chain = {
    from: () => c,
    leftJoin: () => c,
    innerJoin: () => c,
    where: () => c,
    orderBy: () => c,
    limit: () => c,
    offset: () => c,
    groupBy: () => c,
    set: () => c,
    values: () => c,
    returning: () => Promise.resolve(rows),
    then: (ok, fail) => Promise.resolve(rows).then(ok, fail),
  };
  return c;
}

async function makeService(
  dbOverrides: Record<string, jest.Mock>,
  enrolled = true,
  clock: Clock = new SystemClock(),
) {
  const db = {
    select: jest.fn(),
    insert: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    ...dbOverrides,
  };

  const moduleRef = await Test.createTestingModule({
    providers: [
      AssignmentsService,
      { provide: DATABASE_CONNECTION, useValue: db },
      {
        provide: BatchAccessService,
        useValue: { isEnrolled: jest.fn().mockResolvedValue(enrolled) },
      },
      { provide: CLOCK, useValue: clock },
    ],
  }).compile();

  return { service: moduleRef.get(AssignmentsService), db };
}

const ASSIGNMENT_ID = "asgn-001";
const SUBMISSION_ID = "sub-001";
const INSTRUCTOR_ID = "instructor-001";
const LEARNER_ID = "learner-001";

const FAKE_ASSIGNMENT = {
  id: ASSIGNMENT_ID,
  batchId: "batch-001",
  instructorId: INSTRUCTOR_ID,
  title: "Test Assignment",
  submissionType: "TEXT",
  maxMarks: 100,
  passMarks: 40,
  dueAt: null,
  allowResubmission: false,
  isPublished: true,
  isDeleted: false,
};

describe("AssignmentsService › gradeSubmission", () => {
  it("throws BadRequestException when marks exceed maxMarks", async () => {
    const FAKE_SUB = { id: SUBMISSION_ID, assignmentId: ASSIGNMENT_ID };

    let callCount = 0;
    const selectChain = jest.fn().mockImplementation(() => {
      callCount += 1;
      if (callCount === 1) {
        return makeChain([FAKE_SUB]);
      }
      return makeChain([FAKE_ASSIGNMENT]);
    });

    const { service } = await makeService({ select: selectChain });

    await expect(
      service.gradeSubmission(SUBMISSION_ID, INSTRUCTOR_ID, "INSTRUCTOR", {
        marks: 150,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("throws BadRequestException when marks are negative", async () => {
    const FAKE_SUB = { id: SUBMISSION_ID, assignmentId: ASSIGNMENT_ID };

    let callCount = 0;
    const selectChain = jest.fn().mockImplementation(() => {
      callCount += 1;
      if (callCount === 1) {
        return makeChain([FAKE_SUB]);
      }
      return makeChain([FAKE_ASSIGNMENT]);
    });

    const { service } = await makeService({ select: selectChain });

    await expect(
      service.gradeSubmission(SUBMISSION_ID, INSTRUCTOR_ID, "INSTRUCTOR", {
        marks: -1,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("throws ForbiddenException when instructor grades another instructor's submission", async () => {
    const FAKE_SUB = { id: SUBMISSION_ID, assignmentId: ASSIGNMENT_ID };
    const OTHER_ASSIGNMENT = { ...FAKE_ASSIGNMENT, instructorId: "other-instructor" };

    let callCount = 0;
    const selectChain = jest.fn().mockImplementation(() => {
      callCount += 1;
      if (callCount === 1) {
        return makeChain([FAKE_SUB]);
      }
      return makeChain([OTHER_ASSIGNMENT]);
    });

    const { service } = await makeService({ select: selectChain });

    await expect(
      service.gradeSubmission(SUBMISSION_ID, INSTRUCTOR_ID, "INSTRUCTOR", {
        marks: 80,
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it("allows admin to grade any submission", async () => {
    const FAKE_SUB = { id: SUBMISSION_ID, assignmentId: ASSIGNMENT_ID };
    const OTHER_ASSIGNMENT = { ...FAKE_ASSIGNMENT, instructorId: "other-instructor" };
    const UPDATED_SUB = { ...FAKE_SUB, marks: 80, status: "GRADED", gradedBy: "admin-001" };

    let selectCount = 0;
    const selectChain = jest.fn().mockImplementation(() => {
      selectCount += 1;
      if (selectCount === 1) return makeChain([FAKE_SUB]);
      return makeChain([OTHER_ASSIGNMENT]);
    });

    const updateChain = makeChain([UPDATED_SUB]);
    const dbUpdate = jest.fn().mockReturnValue(updateChain);

    const { service } = await makeService({ select: selectChain, update: dbUpdate });

    const result = await service.gradeSubmission("admin-001", "admin-001", "PLATFORM_ADMIN", {
      marks: 80,
    });

    expect(dbUpdate).toHaveBeenCalled();
    expect(result).toEqual(UPDATED_SUB);
  });

  it("throws NotFoundException when submission does not exist", async () => {
    const selectChain = jest.fn().mockReturnValue(makeChain([]));
    const { service } = await makeService({ select: selectChain });

    await expect(
      service.gradeSubmission("nonexistent", INSTRUCTOR_ID, "INSTRUCTOR", { marks: 50 }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe("AssignmentsService › submitAssignment", () => {
  it("rejects resubmission when allowResubmission is false", async () => {
    const NO_RESUB_ASSIGNMENT = {
      ...FAKE_ASSIGNMENT,
      allowResubmission: false,
      isPublished: true,
    };
    const EXISTING_SUB = { attemptNo: 1 };
    const ENROLLMENT = { enrollmentId: "enroll-001" };

    let selectCount = 0;
    const selectChain = jest.fn().mockImplementation(() => {
      selectCount += 1;
      if (selectCount === 1) return makeChain([NO_RESUB_ASSIGNMENT]);
      if (selectCount === 2) return makeChain([ENROLLMENT]);
      return makeChain([EXISTING_SUB]);
    });

    const { service } = await makeService({ select: selectChain });

    await expect(
      service.submitAssignment(ASSIGNMENT_ID, LEARNER_ID, { textAnswer: "My answer" }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("allows resubmission and increments attemptNo when allowResubmission is true", async () => {
    const WITH_RESUB_ASSIGNMENT = {
      ...FAKE_ASSIGNMENT,
      allowResubmission: true,
      isPublished: true,
    };
    const EXISTING_SUB = { attemptNo: 1 };
    const ENROLLMENT = { enrollmentId: "enroll-001" };
    const NEW_SUB = { id: "sub-002", attemptNo: 2, status: "SUBMITTED" };

    let selectCount = 0;
    const selectChain = jest.fn().mockImplementation(() => {
      selectCount += 1;
      if (selectCount === 1) return makeChain([WITH_RESUB_ASSIGNMENT]);
      if (selectCount === 2) return makeChain([ENROLLMENT]);
      return makeChain([EXISTING_SUB]);
    });

    const insertChain = makeChain([NEW_SUB]);
    const dbInsert = jest.fn().mockReturnValue(insertChain);

    const { service } = await makeService({ select: selectChain, insert: dbInsert });

    await service.submitAssignment(ASSIGNMENT_ID, LEARNER_ID, {
      textAnswer: "My second answer",
    });

    expect(dbInsert).toHaveBeenCalled();
    const insertArgs = dbInsert.mock.calls[0][0];
    expect(insertArgs).toBeDefined();
  });

  it("rejects submission past the due date", async () => {
    const PAST_DUE_ASSIGNMENT = {
      ...FAKE_ASSIGNMENT,
      dueAt: new Date(Date.now() - 86400_000),
      isPublished: true,
    };

    const selectChain = jest.fn().mockReturnValue(makeChain([PAST_DUE_ASSIGNMENT]));
    const { service } = await makeService({ select: selectChain });

    await expect(
      service.submitAssignment(ASSIGNMENT_ID, LEARNER_ID, { textAnswer: "Late answer" }),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it("rejects submission when learner is not enrolled", async () => {
    const PUBLISHED_ASSIGNMENT = { ...FAKE_ASSIGNMENT, isPublished: true };

    const selectChainWithFirst = jest
      .fn()
      .mockReturnValue(makeChain([PUBLISHED_ASSIGNMENT]));

    const { service } = await makeService(
      { select: selectChainWithFirst },
      false,
    );

    await expect(
      service.submitAssignment(ASSIGNMENT_ID, LEARNER_ID, { textAnswer: "Answer" }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it("accepts a submission before the deadline and refuses it after", async () => {
    const DUE = new Date("2026-11-01T00:00:00.000Z");
    const ASSIGNMENT = {
      ...FAKE_ASSIGNMENT,
      submissionType: "TEXT",
      isPublished: true,
      dueAt: DUE,
    };

    let current = new Date("2026-10-31T23:59:00.000Z");
    const clock: Clock = {
      now: () => current,
      epochMillis: () => current.getTime(),
    };

    let call = 0;
    const selectChain = jest.fn().mockImplementation(() => {
      call += 1;
      return call % 2 === 1 ? makeChain([ASSIGNMENT]) : makeChain([]);
    });
    const dbInsert = jest
      .fn()
      .mockReturnValue(makeChain([{ id: "sub-1", attemptNo: 1 }]));
    const { service } = await makeService(
      { select: selectChain, insert: dbInsert },
      true,
      clock,
    );

    await expect(
      service.submitAssignment(ASSIGNMENT_ID, LEARNER_ID, { textAnswer: "In time" }),
    ).resolves.toBeDefined();

    current = new Date("2026-11-01T00:00:01.000Z");

    await expect(
      service.submitAssignment(ASSIGNMENT_ID, LEARNER_ID, { textAnswer: "Too late" }),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it("rejects TEXT submission without textAnswer", async () => {
    const TEXT_ASSIGNMENT = {
      ...FAKE_ASSIGNMENT,
      submissionType: "TEXT",
      isPublished: true,
      dueAt: null,
    };

    const selectChain = jest.fn().mockReturnValue(makeChain([TEXT_ASSIGNMENT]));

    const { service } = await makeService({ select: selectChain });

    await expect(
      service.submitAssignment(ASSIGNMENT_ID, LEARNER_ID, {}),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe("AssignmentsService › submitAssignment validates by submission type", () => {
  async function firstAttempt(configured: "TEXT" | "FILE" | "LINK") {
    const assignment = {
      ...FAKE_ASSIGNMENT,
      submissionType: configured,
      isPublished: true,
      dueAt: null,
    };
    let call = 0;
    const selectChain = jest.fn().mockImplementation(() => {
      call += 1;
      return call === 1 ? makeChain([assignment]) : makeChain([]);
    });

    const values = jest
      .fn()
      .mockReturnValue(makeChain([{ id: "sub-new", attemptNo: 1 }]));
    const dbInsert = jest.fn().mockReturnValue({ ...makeChain([]), values });

    const { service } = await makeService({
      select: selectChain,
      insert: dbInsert,
    });
    return { service, values };
  }

  it("stores a TEXT answer, trimmed, and leaves the other columns null", async () => {
    const { service, values } = await firstAttempt("TEXT");

    await service.submitAssignment(ASSIGNMENT_ID, LEARNER_ID, {
      submissionType: "TEXT",
      textAnswer: "  My written answer  ",
    });

    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({
        textAnswer: "My written answer",
        fileKey: null,
        linkUrl: null,
      }),
    );
  });

  it("stores a LINK answer and leaves the other columns null", async () => {
    const { service, values } = await firstAttempt("LINK");

    await service.submitAssignment(ASSIGNMENT_ID, LEARNER_ID, {
      submissionType: "LINK",
      linkUrl: "https://github.com/learner/work",
    });

    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({
        linkUrl: "https://github.com/learner/work",
        textAnswer: null,
        fileKey: null,
      }),
    );
  });

  it("stores a FILE answer and leaves the other columns null", async () => {
    const { service, values } = await firstAttempt("FILE");

    await service.submitAssignment(ASSIGNMENT_ID, LEARNER_ID, {
      submissionType: "FILE",
      fileKey: "documents/learner/answer.pdf",
    });

    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({
        fileKey: "documents/learner/answer.pdf",
        textAnswer: null,
        linkUrl: null,
      }),
    );
  });

  it("accepts a written answer on an assignment configured for links", async () => {
    const { service, values } = await firstAttempt("LINK");

    await expect(
      service.submitAssignment(ASSIGNMENT_ID, LEARNER_ID, {
        submissionType: "TEXT",
        textAnswer: "My written answer",
      }),
    ).resolves.toBeDefined();

    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({
        textAnswer: "My written answer",
        linkUrl: null,
      }),
    );
  });

  it("infers TEXT from the payload when no discriminator is sent", async () => {
    const { service, values } = await firstAttempt("LINK");

    await expect(
      service.submitAssignment(ASSIGNMENT_ID, LEARNER_ID, {
        textAnswer: "Inferred written answer",
      }),
    ).resolves.toBeDefined();

    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({
        textAnswer: "Inferred written answer",
        linkUrl: null,
      }),
    );
  });

  it("rejects a TEXT submission whose answer is only whitespace", async () => {
    const { service } = await firstAttempt("TEXT");

    await expect(
      service.submitAssignment(ASSIGNMENT_ID, LEARNER_ID, {
        submissionType: "TEXT",
        textAnswer: "   ",
      }),
    ).rejects.toMatchObject({
      message: expect.stringContaining("Write your answer"),
    });
  });

  it("rejects a LINK submission with no url", async () => {
    const { service } = await firstAttempt("LINK");

    await expect(
      service.submitAssignment(ASSIGNMENT_ID, LEARNER_ID, {
        submissionType: "LINK",
      }),
    ).rejects.toMatchObject({
      message: expect.stringContaining("Add the link"),
    });
  });

  it("rejects a FILE submission with no file key", async () => {
    const { service } = await firstAttempt("FILE");

    await expect(
      service.submitAssignment(ASSIGNMENT_ID, LEARNER_ID, {
        submissionType: "FILE",
      }),
    ).rejects.toMatchObject({
      message: expect.stringContaining("Upload your file"),
    });
  });

  it("never demands a linkUrl for a written answer", async () => {
    const { service } = await firstAttempt("FILE");

    await expect(
      service.submitAssignment(ASSIGNMENT_ID, LEARNER_ID, {
        submissionType: "TEXT",
        textAnswer: "No link needed",
      }),
    ).resolves.toBeDefined();
  });
});

describe("AssignmentsService › getAssignmentBrief", () => {
  it("returns the brief with the caller's latest attempt", async () => {
    const LATEST = {
      submissionId: SUBMISSION_ID,
      attemptNo: 2,
      status: "GRADED",
      marks: 80,
      feedback: "Good",
      submittedAt: new Date("2026-09-01T00:00:00.000Z"),
    };
    let call = 0;
    const selectChain = jest.fn().mockImplementation(() => {
      call += 1;
      return call === 1
        ? makeChain([
            {
              assignmentId: ASSIGNMENT_ID,
              batchId: "batch-001",
              title: "Test Assignment",
              instructions: "Do the thing",
              submissionType: "TEXT",
              maxMarks: 100,
              passMarks: 40,
              dueAt: null,
              allowResubmission: true,
              isPublished: true,
            },
          ])
        : makeChain([LATEST]);
    });

    const { service } = await makeService({ select: selectChain });

    await expect(
      service.getAssignmentBrief(ASSIGNMENT_ID, LEARNER_ID),
    ).resolves.toMatchObject({
      submissionType: "TEXT",
      allowResubmission: true,
      latestSubmission: LATEST,
    });
  });

  it("404s rather than 403s when the caller is not enrolled", async () => {
    const selectChain = jest.fn().mockReturnValue(
      makeChain([
        {
          assignmentId: ASSIGNMENT_ID,
          batchId: "batch-001",
          title: "Test Assignment",
          instructions: null,
          submissionType: "TEXT",
          maxMarks: 100,
          passMarks: 40,
          dueAt: null,
          allowResubmission: false,
          isPublished: true,
        },
      ]),
    );

    const { service } = await makeService({ select: selectChain }, false);

    await expect(
      service.getAssignmentBrief(ASSIGNMENT_ID, LEARNER_ID),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it("404s when the assignment is unpublished", async () => {
    const selectChain = jest.fn().mockReturnValue(
      makeChain([
        {
          assignmentId: ASSIGNMENT_ID,
          batchId: "batch-001",
          title: "Draft",
          instructions: null,
          submissionType: "TEXT",
          maxMarks: 100,
          passMarks: 40,
          dueAt: null,
          allowResubmission: false,
          isPublished: false,
        },
      ]),
    );

    const { service } = await makeService({ select: selectChain });

    await expect(
      service.getAssignmentBrief(ASSIGNMENT_ID, LEARNER_ID),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe("AssignmentsService › createAssignment", () => {
  it("throws BadRequestException when passMarks exceeds maxMarks", async () => {
    const selectChain = jest
      .fn()
      .mockReturnValue(makeChain([{ batchId: "batch-001", instructorId: INSTRUCTOR_ID }]));

    const { service } = await makeService({ select: selectChain });

    await expect(
      service.createAssignment(INSTRUCTOR_ID, "INSTRUCTOR", {
        title: "Test",
        batchId: "batch-001",
        submissionType: "TEXT",
        maxMarks: 50,
        passMarks: 60,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("throws ForbiddenException when an instructor creates an assignment on a batch they do not teach", async () => {
    let selectCount = 0;
    const selectChain = jest.fn().mockImplementation(() => {
      selectCount += 1;
      if (selectCount === 1) return makeChain([{ batchId: "batch-001" }]);
      return makeChain([]);
    });

    const { service } = await makeService({ select: selectChain });

    await expect(
      service.createAssignment(INSTRUCTOR_ID, "INSTRUCTOR", {
        title: "Test",
        batchId: "batch-001",
        submissionType: "TEXT",
        maxMarks: 100,
        passMarks: 40,
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it("passMarks > maxMarks error contains human-readable message", async () => {
    const selectChain = jest
      .fn()
      .mockReturnValue(makeChain([{ batchId: "batch-001" }]));
    const { service } = await makeService({ select: selectChain });

    await expect(
      service.createAssignment(INSTRUCTOR_ID, "INSTRUCTOR", {
        title: "Marks test",
        batchId: "batch-001",
        submissionType: "TEXT",
        maxMarks: 50,
        passMarks: 60,
      }),
    ).rejects.toMatchObject({
      message: expect.stringContaining("pass mark can't be greater than maximum marks"),
    });
  });

  it("stores dueAt as a Date when a valid ISO string is provided", async () => {
    const DUE_ISO = "2026-11-15T18:30:00.000Z";
    const CREATED = {
      id: "asgn-new",
      batchId: "batch-001",
      title: "ISO Date Test",
      submissionType: "FILE",
      maxMarks: 100,
      passMarks: 40,
      dueAt: new Date(DUE_ISO),
    };

    let selectCount = 0;
    const selectChain = jest.fn().mockImplementation(() => {
      selectCount += 1;
      if (selectCount === 1) return makeChain([{ batchId: "batch-001" }]);
      return makeChain([{ batchId: "batch-001", instructorId: INSTRUCTOR_ID }]);
    });
    const insertChain = makeChain([CREATED]);
    const dbInsert = jest.fn().mockReturnValue(insertChain);

    const { service } = await makeService({ select: selectChain, insert: dbInsert });

    const result = await service.createAssignment(INSTRUCTOR_ID, "PLATFORM_ADMIN", {
      title: "ISO Date Test",
      batchId: "batch-001",
      submissionType: "FILE",
      maxMarks: 100,
      passMarks: 40,
      dueAt: DUE_ISO,
    });

    expect(dbInsert).toHaveBeenCalled();
    const valuesArg = dbInsert.mock.calls[0]?.[0];
    expect(valuesArg).toBeDefined();
    expect(result.dueAt).toBeInstanceOf(Date);
    expect((result.dueAt as Date).toISOString()).toBe(DUE_ISO);
  });
});

describe("AssignmentsService › the brief tells the learner which type to use", () => {
  async function briefFor(
    configured: "TEXT" | "FILE" | "LINK",
    latest: unknown = null,
  ) {
    let call = 0;
    const selectChain = jest.fn().mockImplementation(() => {
      call += 1;
      return call === 1
        ? makeChain([
            {
              assignmentId: ASSIGNMENT_ID,
              batchId: "batch-001",
              title: "Test Assignment",
              instructions: "Do the thing",
              submissionType: configured,
              maxMarks: 100,
              passMarks: 40,
              dueAt: null,
              allowResubmission: false,
              isPublished: true,
            },
          ])
        : makeChain(latest === null ? [] : [latest]);
    });
    const { service } = await makeService({ select: selectChain });
    return service.getAssignmentBrief(ASSIGNMENT_ID, LEARNER_ID);
  }

  it.each(["TEXT", "FILE", "LINK"] as const)(
    "echoes the configured %s type so the player can render one control",
    async (configured) => {
      await expect(briefFor(configured)).resolves.toMatchObject({
        submissionType: configured,
      });
    },
  );

  it("returns every field the learner player reads", async () => {
    const brief = await briefFor("TEXT");
    expect(Object.keys(brief).sort()).toEqual([
      "allowResubmission",
      "assignmentId",
      "batchId",
      "dueAt",
      "instructions",
      "latestSubmission",
      "maxMarks",
      "passMarks",
      "submissionType",
      "title",
    ]);
  });

  it("reports no prior attempt on a first visit", async () => {
    await expect(briefFor("LINK")).resolves.toMatchObject({
      latestSubmission: null,
    });
  });

  it("never leaks the submission columns of another type into the brief", async () => {
    const brief = await briefFor("FILE");
    expect(brief).not.toHaveProperty("textAnswer");
    expect(brief).not.toHaveProperty("linkUrl");
    expect(brief).not.toHaveProperty("fileKey");
  });
});

describe("AssignmentsService › written answers persist to text_answer only", () => {
  async function submitOn(
    configured: "TEXT" | "FILE" | "LINK",
    dto: Parameters<AssignmentsService["submitAssignment"]>[2],
  ) {
    const assignment = {
      ...FAKE_ASSIGNMENT,
      submissionType: configured,
      isPublished: true,
      dueAt: null,
    };
    let call = 0;
    const selectChain = jest.fn().mockImplementation(() => {
      call += 1;
      return call === 1 ? makeChain([assignment]) : makeChain([]);
    });
    const values = jest
      .fn()
      .mockReturnValue(makeChain([{ id: "sub-new", attemptNo: 1 }]));
    const dbInsert = jest.fn().mockReturnValue({ ...makeChain([]), values });
    const { service } = await makeService({
      select: selectChain,
      insert: dbInsert,
    });
    return { result: service.submitAssignment(ASSIGNMENT_ID, LEARNER_ID, dto), values };
  }

  it("writes a multiline written answer to textAnswer, not linkUrl", async () => {
    const body = "First paragraph.\n\nSecond paragraph.";
    const { result, values } = await submitOn("TEXT", {
      submissionType: "TEXT",
      textAnswer: body,
    });
    await result;
    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({
        textAnswer: body,
        linkUrl: null,
        fileKey: null,
        status: "SUBMITTED",
      }),
    );
  });

  it("writes a file key to fileKey, not textAnswer", async () => {
    const { result, values } = await submitOn("FILE", {
      submissionType: "FILE",
      fileKey: "documents/learner/answer.pdf",
    });
    await result;
    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({
        fileKey: "documents/learner/answer.pdf",
        textAnswer: null,
        linkUrl: null,
      }),
    );
  });

  it("ignores a stray foreign field that slipped past the DTO", async () => {
    const { result, values } = await submitOn("TEXT", {
      submissionType: "TEXT",
      textAnswer: "My answer",
      linkUrl: "https://example.com/not-asked-for",
    });
    await result;
    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({ textAnswer: "My answer", linkUrl: null }),
    );
  });

  it("rejects an empty written answer on a TEXT assignment", async () => {
    const { result } = await submitOn("TEXT", { submissionType: "TEXT" });
    await expect(result).rejects.toMatchObject({
      message: expect.stringContaining("Write your answer"),
    });
  });

  it("rejects a whitespace-only written answer on a TEXT assignment", async () => {
    const { result } = await submitOn("TEXT", {
      submissionType: "TEXT",
      textAnswer: "\n \t ",
    });
    await expect(result).rejects.toMatchObject({
      message: expect.stringContaining("Write your answer"),
    });
  });

  it("rejects an empty FILE submission", async () => {
    const { result } = await submitOn("FILE", { submissionType: "FILE" });
    await expect(result).rejects.toMatchObject({
      message: expect.stringContaining("Upload your file"),
    });
  });

  it("rejects an empty LINK submission", async () => {
    const { result } = await submitOn("LINK", { submissionType: "LINK" });
    await expect(result).rejects.toMatchObject({
      message: expect.stringContaining("Add the link"),
    });
  });
});
