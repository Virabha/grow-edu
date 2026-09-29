import { validate } from "class-validator";
import { plainToClass } from "class-transformer";
import { CreateAssignmentDto } from "./create-assignment.dto";

async function validateDto(plain: Record<string, unknown>) {
  const instance = plainToClass(CreateAssignmentDto, plain, {
    enableImplicitConversion: true,
  });
  return validate(instance);
}

describe("CreateAssignmentDto — standalone drawer payload", () => {
  it("accepts the exact payload the standalone drawer now sends (B-018 regression)", async () => {
    const errors = await validateDto({
      title: "My standalone assignment",
      batchId: "batch-001",
      instructions: "Synthetic QA standalone assignment. Upload any small file.",
      submissionType: "FILE",
      maxMarks: 10,
      passMarks: 5,
      dueAt: "2026-09-01T18:30:00.000Z",
      allowResubmission: false,
      isPublished: false,
    });
    expect(errors).toHaveLength(0);
  });

  it("rejects a payload that is missing title", async () => {
    const errors = await validateDto({
      batchId: "batch-001",
      submissionType: "FILE",
      maxMarks: 10,
      passMarks: 5,
    });
    expect(errors.some((e) => e.property === "title")).toBe(true);
  });

  it("accepts a full valid payload", async () => {
    const errors = await validateDto({
      title: "My Assignment",
      batchId: "batch-001",
      submissionType: "TEXT",
      maxMarks: 100,
      passMarks: 40,
      dueAt: "2026-11-01T18:30:00.000Z",
    });
    expect(errors).toHaveLength(0);
  });

  it("passes validation when dueAt is an empty string (treats as not provided)", async () => {
    const errors = await validateDto({
      title: "No due date",
      batchId: "batch-001",
      submissionType: "FILE",
      maxMarks: 100,
      passMarks: 40,
      dueAt: "",
    });
    expect(errors).toHaveLength(0);
  });

  it("passes validation when dueAt is omitted entirely", async () => {
    const errors = await validateDto({
      title: "No due date",
      batchId: "batch-001",
      submissionType: "FILE",
      maxMarks: 100,
      passMarks: 40,
    });
    expect(errors).toHaveLength(0);
  });

  it("fails when dueAt is a non-ISO string", async () => {
    const errors = await validateDto({
      title: "Bad date",
      batchId: "batch-001",
      submissionType: "FILE",
      maxMarks: 100,
      passMarks: 40,
      dueAt: "not-a-date",
    });
    expect(errors.some((e) => e.property === "dueAt")).toBe(true);
  });

  it("fails when passMarks is negative", async () => {
    const errors = await validateDto({
      title: "Negative pass",
      batchId: "batch-001",
      submissionType: "FILE",
      maxMarks: 100,
      passMarks: -1,
    });
    expect(errors.some((e) => e.property === "passMarks")).toBe(true);
  });

  it("returns human-readable message for passMarks @Min violation", async () => {
    const errors = await validateDto({
      title: "Marks test",
      batchId: "batch-001",
      submissionType: "FILE",
      maxMarks: 100,
      passMarks: -5,
    });
    const pasErr = errors.find((e) => e.property === "passMarks");
    const messages = Object.values(pasErr?.constraints ?? {});
    expect(messages.some((m) => m.includes("pass mark cannot be negative"))).toBe(true);
  });

  it("returns human-readable message for dueAt @IsDateString violation", async () => {
    const errors = await validateDto({
      title: "Date test",
      batchId: "batch-001",
      submissionType: "FILE",
      maxMarks: 100,
      passMarks: 40,
      dueAt: "bad-date",
    });
    const dueErr = errors.find((e) => e.property === "dueAt");
    const messages = Object.values(dueErr?.constraints ?? {});
    expect(messages.some((m) => m.includes("please enter a valid due date"))).toBe(true);
  });

  it("fails when submissionType is an invalid value", async () => {
    const errors = await validateDto({
      title: "Bad type",
      batchId: "batch-001",
      submissionType: "FILE_UPLOAD",
      maxMarks: 100,
      passMarks: 40,
    });
    expect(errors.some((e) => e.property === "submissionType")).toBe(true);
  });

  it("accepts a past dueAt date (instructors may backfill assignments)", async () => {
    const errors = await validateDto({
      title: "Backfill",
      batchId: "batch-001",
      submissionType: "FILE",
      maxMarks: 100,
      passMarks: 40,
      dueAt: "2020-01-01T00:00:00.000Z",
    });
    expect(errors).toHaveLength(0);
  });
});
