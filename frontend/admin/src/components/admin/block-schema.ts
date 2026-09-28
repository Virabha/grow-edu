import { z } from "zod";
import type { BlockFieldSpec, BlockItemFieldSpec } from "@/components/admin/block-field";
import { siteLink } from "@/features/landing-studio/landing-schema";

function isLinkFieldKey(key: string) {
  return key === "href" || key.endsWith("Link") || key.endsWith("Href");
}

const limited = (max: number) =>
  z.string().trim().max(max, `Keep this under ${max} characters`);

function asText(value: unknown) {
  return typeof value === "string" ? value : "";
}

function textField(max: number) {
  return z.preprocess(asText, limited(max));
}

function linkField() {
  return z.preprocess(asText, siteLink);
}

function itemFieldSchema(item: BlockItemFieldSpec) {
  if (isLinkFieldKey(item.key)) return linkField();
  if (item.key === "tone") {
    return z.preprocess(
      asText,
      limited(40).refine(
        (value) => !value || value === "batch" || value === "course" || value === "neutral",
        "Use batch, course, or neutral",
      ),
    );
  }
  return textField(item.type === "textarea" ? 500 : 120);
}

function stemOf(key: string) {
  if (key.endsWith("Text")) return key.slice(0, -4);
  if (key.endsWith("Label")) return key.slice(0, -5);
  if (key.endsWith("Action")) return key.slice(0, -6);
  return null;
}

export function contentBlockSchema(fields: BlockFieldSpec[]) {
  const shape: Record<string, z.ZodTypeAny> = {};

  for (const field of fields) {
    if (field.type === "list") {
      shape[field.key] = z.preprocess(
        (value) => (Array.isArray(value) ? value.filter((item) => typeof item === "string") : []),
        z.array(limited(200).min(1, "Remove the blank item")).max(16, "Use at most 16 items"),
      );
      continue;
    }

    if (field.type === "repeater") {
      const itemFields = field.itemFields ?? [];
      const itemShape: Record<string, z.ZodTypeAny> = {};
      for (const item of itemFields) itemShape[item.key] = itemFieldSchema(item);
      shape[field.key] = z
        .preprocess((value) => {
          if (!Array.isArray(value)) return [];
          return value.map((row) => {
            const source =
              row !== null && typeof row === "object" ? (row as Record<string, unknown>) : {};
            const next: Record<string, string> = {};
            for (const item of itemFields) next[item.key] = asText(source[item.key]);
            return next;
          });
        }, z.array(z.object(itemShape)).max(12, "Use at most 12 rows"))
        .superRefine((rows, ctx) => {
          if (!Array.isArray(rows)) return;
          rows.forEach((row, index) => {
            const record = row as Record<string, string>;
            const filled = itemFields.some((item) => record[item.key]?.trim());
            const first = itemFields[0];
            if (!filled && first) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: [index, first.key],
                message: "Fill this row or remove it",
              });
            }
          });
        });
      continue;
    }

    if (field.type === "text" && isLinkFieldKey(field.key)) {
      shape[field.key] = linkField();
      continue;
    }

    shape[field.key] = textField(field.type === "textarea" ? 2000 : 300);
  }

  return z.object(shape).superRefine((value, ctx) => {
    const record = value as Record<string, unknown>;
    for (const field of fields) {
      const stem = stemOf(field.key);
      if (!stem) continue;
      const linkKey = fields.find((item) => item.key === `${stem}Link` || item.key === `${stem}Href`)?.key;
      if (!linkKey || linkKey === field.key) continue;
      const label = asText(record[field.key]).trim();
      const href = asText(record[linkKey]).trim();
      if (label && !href) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [linkKey],
          message: "Add a link for this label",
        });
      }
      if (href && !label) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [field.key],
          message: "Add a label for this link",
        });
      }
    }
  });
}
