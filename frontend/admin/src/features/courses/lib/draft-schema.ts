import { z } from "zod";
import type { FieldPartition } from "../hooks/use-course-autosave";

const nonEmpty = z.string().trim().min(1);

export const courseDraftFieldSchemas = {
  title: nonEmpty.max(200),
  slug: nonEmpty
    .max(120)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens"),
  shortDescription: z.string().max(300),
  description: z.string(),
  descriptionRich: z.array(z.record(z.string(), z.unknown())),
  targetExam: z.string().max(120),
  language: nonEmpty.max(60),
  level: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED", "ALL_LEVELS"]),
  levelId: z.string(),
  thumbnail: z.string(),
  promoVideoId: z.string(),
  categoryId: z.string(),
  deliveryMode: z.enum(["LIVE", "RECORDED", "HYBRID"]),
  capacity: z.number().int().min(1),
  estimatedDurationMinutes: z.number().int().min(0),
  outcomes: z.array(z.string()),
  requirements: z.array(z.string()),
  targetAudience: z.array(z.string()),
  skills: z.array(z.string()),
  faq: z.array(
    z.object({ question: nonEmpty, answer: nonEmpty }),
  ),
  startDate: z.string().datetime().nullable(),
  endDate: z.string().datetime().nullable(),
  price: z.number().min(0),
  compareAtPrice: z.number().min(0).nullable(),
  currency: nonEmpty.max(8),
  visibility: z.enum(["PUBLIC", "CORPORATE_ONLY", "UNLISTED"]),
  awardsCertificate: z.boolean(),
  certificateDesignId: z.string(),
} as const;

type DraftField = keyof typeof courseDraftFieldSchemas;

function isDraftField(field: string): field is DraftField {
  return field in courseDraftFieldSchemas;
}

export function partitionCourseDraft(
  patch: Record<string, unknown>,
): FieldPartition {
  const valid: Record<string, unknown> = {};
  const invalid: string[] = [];

  for (const [field, value] of Object.entries(patch)) {
    if (!isDraftField(field)) {
      invalid.push(field);
      continue;
    }
    const result = courseDraftFieldSchemas[field].safeParse(value);
    if (result.success) {
      valid[field] = result.data;
    } else {
      invalid.push(field);
    }
  }

  return { valid, invalid };
}

export function draftFieldError(
  field: string,
  value: unknown,
): string | null {
  if (!isDraftField(field)) return null;
  const result = courseDraftFieldSchemas[field].safeParse(value);
  if (result.success) return null;
  return result.error.issues[0]?.message ?? "That value is not valid";
}
