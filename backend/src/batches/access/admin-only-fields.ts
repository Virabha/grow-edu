export const ADMIN_ONLY_BATCH_FIELDS = [
  "price",
  "compareAtPrice",
  "currency",
  "visibility",
  "status",
  "certificateDesignId",
  "awardsCertificate",
] as const;

export type AdminOnlyBatchField = (typeof ADMIN_ONLY_BATCH_FIELDS)[number];
