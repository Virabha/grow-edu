import {
  Inject,
  Injectable,
} from "@nestjs/common";
import { and, asc, eq, inArray, or } from "drizzle-orm";
import { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import { DATABASE_CONNECTION } from "../../database/database.module";
import * as schema from "../../database/schema";
import {
  batchInstructors,
  batches,
} from "../../database/schema";
import { SignedInViewer } from "../access/batch-access.service";

@Injectable()
export class ApprovalsService {
  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
  ) {}

  async mine(viewer: SignedInViewer) {
    const instructed = await this.db
      .select({ batchId: batchInstructors.batchId })
      .from(batchInstructors)
      .where(eq(batchInstructors.instructorId, viewer.userId));

    const instructedIds = instructed.map((r) => r.batchId);

    const rows = await this.db
      .select({
        batchId: batches.batchId,
        title: batches.title,
        reviewState: batches.reviewState,
        reviewNotes: batches.reviewNotes,
        submittedAt: batches.submittedAt,
        reviewedAt: batches.reviewedAt,
      })
      .from(batches)
      .where(
        and(
          eq(batches.isDeleted, false),
          instructedIds.length > 0
            ? or(
                eq(batches.createdBy, viewer.userId),
                inArray(batches.batchId, instructedIds),
              )
            : eq(batches.createdBy, viewer.userId),
        ),
      )
      .orderBy(asc(batches.updatedAt));

    return rows.map((row) => ({
      batchId: row.batchId,
      title: row.title,
      reviewState: row.reviewState,
      reviewNotes: row.reviewNotes,
      submittedAt: row.submittedAt ? row.submittedAt.toISOString() : null,
      reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
    }));
  }
}
