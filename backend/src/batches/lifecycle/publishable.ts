import type { batches, lessons } from "../../database/schema";

type BatchRow = typeof batches.$inferSelect;
type LessonRow = typeof lessons.$inferSelect;

export interface Readiness {
  ready: boolean;
  submittable: boolean;
  missing: MissingRequirement[];
}

export interface MissingRequirement {
  field: string;
  step: "basic" | "more" | "curriculum" | "publish";
  message: string;
  blocksSubmission: boolean;
}

export interface PublishableInput {
  batch: BatchRow;
  instructorCount: number;
  sectionCount: number;
  items: LessonRow[];
}

export function readinessOf(input: PublishableInput): Readiness {
  const { batch, sectionCount, items } = input;
  const instructorCount = Number(input.instructorCount) || 0;
  const outcomes = (batch.outcomes ?? []).filter(
    (outcome) => typeof outcome === "string" && outcome.trim().length > 0,
  );
  const missing: MissingRequirement[] = [];

  if (!batch.title?.trim()) {
    missing.push({
      field: "title",
      step: "basic",
      message: "Give the course a title",
      blocksSubmission: true,
    });
  }

  if (!batch.thumbnail?.trim()) {
    missing.push({
      field: "thumbnail",
      step: "basic",
      message: "Upload a thumbnail — it is the catalogue card image",
      blocksSubmission: true,
    });
  }

  if (!batch.categoryId?.trim()) {
    missing.push({
      field: "categoryId",
      step: "basic",
      message: "Choose a category for the course",
      blocksSubmission: true,
    });
  }

  if (!batch.description?.trim() && !batch.shortDescription?.trim()) {
    missing.push({
      field: "description",
      step: "more",
      message: "Write a description of the course",
      blocksSubmission: true,
    });
  }

  if (outcomes.length === 0) {
    missing.push({
      field: "outcomes",
      step: "more",
      message: "List at least one outcome — what a learner can do afterwards",
      blocksSubmission: true,
    });
  }

  if (batch.deliveryMode !== "RECORDED" && (!batch.startDate || !batch.endDate)) {
    missing.push({
      field: "schedule",
      step: "basic",
      message: "A live or hybrid course needs a start and end date",
      blocksSubmission: true,
    });
  }

  if (instructorCount === 0) {
    missing.push({
      field: "instructors",
      step: "publish",
      message: "Assign at least one instructor",
      blocksSubmission: true,
    });
  }

  if (sectionCount === 0) {
    missing.push({
      field: "curriculum",
      step: "curriculum",
      message: "Add at least one section",
      blocksSubmission: true,
    });
  } else if (items.length === 0) {
    missing.push({
      field: "curriculum",
      step: "curriculum",
      message: "Add at least one item to the curriculum",
      blocksSubmission: true,
    });
  }

  for (const item of items) {
    const incompleteFor = incompleteReason(item);
    if (incompleteFor !== null) {
      missing.push({
        field: `item:${item.lessonId}`,
        step: "curriculum",
        message: `“${item.title}” ${incompleteFor}`,
        blocksSubmission: true,
      });
    }
  }

  const price = Number(batch.price);
  const compareAtPrice =
    batch.compareAtPrice === null ? null : Number(batch.compareAtPrice);

  if (!Number.isFinite(price) || price < 0) {
    missing.push({
      field: "price",
      step: "publish",
      message:
        "Set a price above ₹0, or switch the course to free — a negative price cannot be sold",
      blocksSubmission: true,
    });
  } else if (compareAtPrice !== null && Number.isFinite(compareAtPrice)) {
    if (price === 0) {
      missing.push({
        field: "compareAtPrice",
        step: "publish",
        message:
          "A free course cannot show a compare-at price — clear it or give the course a price",
        blocksSubmission: true,
      });
    } else if (compareAtPrice <= price) {
      missing.push({
        field: "compareAtPrice",
        step: "publish",
        message:
          "The compare-at price has to be higher than the price, or leave it empty",
        blocksSubmission: true,
      });
    }
  }

  if (batch.awardsCertificate && !batch.certificateDesignId) {
    missing.push({
      field: "certificateDesignId",
      step: "publish",
      message:
        "This course says it awards a certificate — choose a template for it",
      blocksSubmission: false,
    });
  }

  return {
    ready: missing.length === 0,
    missing,
    submittable: missing.every((entry) => !entry.blocksSubmission),
  };
}

function incompleteReason(item: LessonRow): string | null {
  switch (item.type) {
    case "VIDEO":
      return item.videoUrl === null ? "has no video" : null;
    case "DOCUMENT":
      return item.documentFileKey === null ? "has no document" : null;
    case "AUDIO":
      return item.audioUrl === null ? "has no audio" : null;
    case "QUIZ":
      return item.quizId === null ? "is not linked to a quiz" : null;
    case "CODING":
      return item.problemId === null ? "is not linked to a problem" : null;
    case "ASSIGNMENT":
      return item.assignmentId === null
        ? "is not linked to an assignment"
        : null;
    case "LIVE_SESSION":
      return item.sessionId === null ? "is not linked to a session" : null;
    default:
      return null;
  }
}
