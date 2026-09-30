import { sql } from "drizzle-orm";
import {
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { userRoleEnum } from "./enums";
import { organizationId } from "./organizations";

export const INVITATION_STATUSES = [
  "PENDING",
  "ACCEPTED",
  "REVOKED",
  "EXPIRED",
] as const;

export type InvitationStatus = (typeof INVITATION_STATUSES)[number];

export const invitations = pgTable(
  "invitations",
  {
    organizationId: organizationId(),
    invitationId: text("invitation_id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    email: text("email").notNull(),
    batchId: text("batch_id").notNull(),
    invitedBy: text("invited_by").notNull(),
    role: userRoleEnum("role").notNull().default("LEARNER"),
    status: text("status").$type<InvitationStatus>().notNull().default("PENDING"),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    lastSentAt: timestamp("last_sent_at"),
    acceptedAt: timestamp("accepted_at"),
    revokedAt: timestamp("revoked_at"),
    acceptedUserId: text("accepted_user_id"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    emailIdx: index("invitations_email_idx").on(table.email),
    tokenHashIdx: index("invitations_token_hash_idx").on(table.tokenHash),
    batchIdx: index("invitations_batch_idx").on(table.batchId),
    statusIdx: index("invitations_status_idx").on(table.status),
    invitedByIdx: index("invitations_invited_by_idx").on(table.invitedBy),
    onePendingPerBatchEmail: uniqueIndex("invitations_batch_email_pending_key")
      .on(table.batchId, table.email)
      .where(sql`${table.status} = 'PENDING'`),
  }),
);
