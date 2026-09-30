import { validate } from "class-validator";
import { plainToClass } from "class-transformer";
import { SubmitAssignmentDto } from "./submit-assignment.dto";

async function validateDto(plain: Record<string, unknown>) {
  const instance = plainToClass(SubmitAssignmentDto, plain, {
    enableImplicitConversion: true,
  });
  const errors = await validate(instance);
  return { instance, errors };
}

describe("SubmitAssignmentDto — each type carries only its own field", () => {
  it("accepts a TEXT submission carrying only a written answer", async () => {
    const { errors } = await validateDto({
      submissionType: "TEXT",
      textAnswer: "My written answer spanning\nmultiple lines.",
    });
    expect(errors).toHaveLength(0);
  });

  it("accepts a LINK submission carrying only a url", async () => {
    const { errors } = await validateDto({
      submissionType: "LINK",
      linkUrl: "https://github.com/learner/work",
    });
    expect(errors).toHaveLength(0);
  });

  it("accepts a FILE submission carrying only a file key", async () => {
    const { errors } = await validateDto({
      submissionType: "FILE",
      fileKey: "documents/learner/answer.pdf",
    });
    expect(errors).toHaveLength(0);
  });

  it("rejects a TEXT submission that also carries a linkUrl", async () => {
    const { errors } = await validateDto({
      submissionType: "TEXT",
      textAnswer: "My written answer",
      linkUrl: "https://github.com/learner/work",
    });
    expect(errors.some((e) => e.property === "linkUrl")).toBe(true);
  });

  it("rejects a LINK submission that also carries a textAnswer", async () => {
    const { errors } = await validateDto({
      submissionType: "LINK",
      linkUrl: "https://github.com/learner/work",
      textAnswer: "A written answer nobody asked for",
    });
    expect(errors.some((e) => e.property === "textAnswer")).toBe(true);
  });

  it("rejects a FILE submission that also carries a textAnswer", async () => {
    const { errors } = await validateDto({
      submissionType: "FILE",
      fileKey: "documents/learner/answer.pdf",
      textAnswer: "A written answer nobody asked for",
    });
    expect(errors.some((e) => e.property === "textAnswer")).toBe(true);
  });

  it("does not reject a foreign field that is blank", async () => {
    const { errors } = await validateDto({
      submissionType: "TEXT",
      textAnswer: "My written answer",
      linkUrl: "",
    });
    expect(errors).toHaveLength(0);
  });

  it("drops a whitespace-only linkUrl instead of failing the url format check", async () => {
    const { instance, errors } = await validateDto({
      submissionType: "LINK",
      linkUrl: "   ",
    });
    expect(errors).toHaveLength(0);
    expect(instance.linkUrl).toBeUndefined();
  });

  it("drops a whitespace-only textAnswer so the service can reject it by type", async () => {
    const { instance, errors } = await validateDto({
      submissionType: "TEXT",
      textAnswer: "   ",
    });
    expect(errors).toHaveLength(0);
    expect(instance.textAnswer).toBeUndefined();
  });

  it("rejects a LINK submission whose url is not a url", async () => {
    const { errors } = await validateDto({
      submissionType: "LINK",
      linkUrl: "not a url",
    });
    expect(errors.some((e) => e.property === "linkUrl")).toBe(true);
  });

  it("rejects an unknown submissionType", async () => {
    const { errors } = await validateDto({
      submissionType: "ESSAY",
      textAnswer: "My written answer",
    });
    expect(errors.some((e) => e.property === "submissionType")).toBe(true);
  });

  it("still allows an undeclared payload so the service can infer the type", async () => {
    const { errors } = await validateDto({ textAnswer: "My written answer" });
    expect(errors).toHaveLength(0);
  });

  it("trims the surviving value", async () => {
    const { instance } = await validateDto({
      submissionType: "TEXT",
      textAnswer: "  padded answer  ",
    });
    expect(instance.textAnswer).toBe("padded answer");
  });
});
