import { Inject, Injectable, Logger, OnModuleInit } from "@nestjs/common";
import { and, eq, inArray } from "drizzle-orm";
import { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import { CLOCK, Clock } from "../common/clock";
import { DATABASE_CONNECTION } from "../database/database.module";
import * as schema from "../database/schema";
import { aiBatches, aiBatchItems } from "../database/schema";
import { DEFAULT_ORGANIZATION_ID } from "../database/schema/organizations";
import { JOB_QUEUE, JobQueue, registerAndRepeat } from "../jobs/job-queue";
import { AiService } from "./ai.service";
import {
  MODEL_PROVIDER,
  ModelProvider,
  ModelRequest,
} from "./model-provider";

export const BATCH_RECONCILE_JOB = "ai.batches.reconcile";
const RECONCILE_EVERY_MS = 60_000;
const MAX_RECONCILE_ATTEMPTS = 3;
const REFERENCE_PERSIST_ATTEMPTS = 3;
const UNACCOUNTED_REASON = "The provider returned no result for this item";

export interface BatchSubmission {
  feature: string;
  model: string;
  organizationId: string | null;
  requestedBy: string | null;
  items: {
    reference: string;
    request: ModelRequest;
    context: Record<string, unknown>;
  }[];
}

export interface ReconciledItem {
  reference: string;
  context: unknown;
  state: "SUCCEEDED" | "FAILED";
  text: string;
  structured: unknown;
  failureReason: string | null;
}

export interface BatchOutcome {
  succeeded: number;
  failed: number;
}

export type BatchReconciler = (item: ReconciledItem) => Promise<void>;
export type BatchCompletionCallback = (
  requestedBy: string | null,
  outcome: BatchOutcome,
) => Promise<void>;

@Injectable()
export class AiBatchService implements OnModuleInit {
  private readonly logger = new Logger(AiBatchService.name);
  private readonly reconcilers = new Map<string, BatchReconciler>();
  private readonly completionCallbacks = new Map<string, BatchCompletionCallback>();
  private readonly reconcileAttempts = new Map<string, number>();
  private readonly unpersistedReferences = new Map<string, string>();

  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(MODEL_PROVIDER) private readonly provider: ModelProvider,
    @Inject(JOB_QUEUE) private readonly jobs: JobQueue,
    private readonly ai: AiService,
  ) {}

  onModuleInit(): void {
    registerAndRepeat(
      this.jobs,
      BATCH_RECONCILE_JOB,
      () => this.reconcile(),
      RECONCILE_EVERY_MS,
      (err) => this.logger.error(`Could not schedule batch reconcile: ${String(err)}`),
    );
  }

  registerReconciler(feature: string, reconciler: BatchReconciler): void {
    this.reconcilers.set(feature, reconciler);
  }

  registerCompletionCallback(feature: string, callback: BatchCompletionCallback): void {
    this.completionCallbacks.set(feature, callback);
  }

  async submit(submission: BatchSubmission): Promise<string> {
    const now = this.clock.now();
    const [batch] = await this.db
      .insert(aiBatches)
      .values({
        organizationId: submission.organizationId ?? DEFAULT_ORGANIZATION_ID,
        feature: submission.feature,
        model: submission.model,
        requestedBy: submission.requestedBy,
        status: "SUBMITTED",
        submittedAt: now,
      })
      .returning();

    await this.db.insert(aiBatchItems).values(
      submission.items.map((item) => ({
        batchId: batch.batchId,
        reference: item.reference,
        state: "PENDING" as const,
        context: item.context,
        createdAt: now,
      })),
    );

    let providerReference: string;
    try {
      providerReference = await this.provider.submitBatch(
        submission.items.map((item) => ({
          reference: item.reference,
          request: item.request,
        })),
      );
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      await this.abandonSubmission(batch.batchId, submission, reason);
      return batch.batchId;
    }

    try {
      await this.persistProviderReference(batch.batchId, providerReference);
    } catch (error) {
      this.unpersistedReferences.set(batch.batchId, providerReference);
      this.logger.error(
        `Provider batch ${providerReference} was accepted for ai batch ${batch.batchId} but its reference could not be stored (${String(error)}); reconcile will retry, and the results must be recovered by hand if this process restarts first`,
      );
    }

    return batch.batchId;
  }

  async reconcile(): Promise<void> {
    const open = await this.db
      .select()
      .from(aiBatches)
      .where(eq(aiBatches.status, "SUBMITTED"));

    for (const batch of open) {
      const providerReference =
        batch.providerReference ??
        (await this.recoverProviderReference(batch.batchId));

      if (!providerReference) {
        this.logger.warn(
          `Batch ${batch.batchId} is SUBMITTED with no provider reference and cannot be polled`,
        );
        continue;
      }
      try {
        await this.reconcileBatch(batch.batchId, providerReference, batch.feature, batch.model, batch.organizationId, batch.requestedBy);
      } catch (error) {
        this.logger.error(
          `Could not reconcile batch ${batch.batchId}: ${String(error)}`,
        );
      }
    }
  }

  private async recoverProviderReference(batchId: string): Promise<string | null> {
    const providerReference = this.unpersistedReferences.get(batchId);
    if (!providerReference) return null;

    try {
      await this.persistProviderReference(batchId, providerReference);
      this.unpersistedReferences.delete(batchId);
      this.logger.log(
        `Stored the provider reference for batch ${batchId} on a later attempt`,
      );
    } catch (error) {
      this.logger.error(
        `Could not store the provider reference for batch ${batchId} (${String(error)}); reconciling from memory this cycle`,
      );
    }

    return providerReference;
  }

  private async persistProviderReference(
    batchId: string,
    providerReference: string,
  ): Promise<void> {
    let lastError: unknown;
    for (let attempt = 1; attempt <= REFERENCE_PERSIST_ATTEMPTS; attempt += 1) {
      try {
        await this.db
          .update(aiBatches)
          .set({ providerReference })
          .where(eq(aiBatches.batchId, batchId));
        return;
      } catch (error) {
        lastError = error;
        if (attempt < REFERENCE_PERSIST_ATTEMPTS) {
          await new Promise((resolve) => setTimeout(resolve, attempt * 100));
        }
      }
    }
    throw lastError;
  }

  private async abandonSubmission(
    batchId: string,
    submission: BatchSubmission,
    reason: string,
  ): Promise<void> {
    const trimmed = reason.slice(0, 400);

    await this.db
      .update(aiBatches)
      .set({ status: "FAILED", failureReason: trimmed, completedAt: this.clock.now() })
      .where(eq(aiBatches.batchId, batchId));

    await this.db
      .update(aiBatchItems)
      .set({ state: "FAILED", failureReason: trimmed })
      .where(
        and(
          eq(aiBatchItems.batchId, batchId),
          eq(aiBatchItems.state, "PENDING"),
        ),
      );

    await this.ai.record(
      {
        feature: submission.feature,
        model: submission.model,
        organizationId: submission.organizationId,
      },
      "FAILED",
      null,
      trimmed,
      true,
    );

    await this.runReconcilers(batchId, submission.feature);
  }

  private async reconcileBatch(
    batchId: string,
    providerReference: string,
    feature: string,
    model: string,
    organizationId: string,
    requestedBy: string | null,
  ): Promise<void> {
    const poll = await this.provider.pollBatch(providerReference);
    if (!poll.complete) return;

    for (const result of poll.items) {
      const failureReason =
        result.state === "SUCCEEDED" ? null : result.message.slice(0, 400);

      const [claimed] = await this.db
        .update(aiBatchItems)
        .set({
          state: result.state === "SUCCEEDED" ? "SUCCEEDED" : "FAILED",
          resultText: result.response?.text ?? null,
          resultStructured: result.response?.structured ?? null,
          failureReason,
        })
        .where(
          and(
            eq(aiBatchItems.batchId, batchId),
            eq(aiBatchItems.reference, result.reference),
            eq(aiBatchItems.state, "PENDING"),
          ),
        )
        .returning();

      if (!claimed) continue;

      await this.ai.record(
        { feature, model, organizationId },
        result.state === "SUCCEEDED" ? "SUCCEEDED" : "FAILED",
        result.response?.usage ?? null,
        failureReason,
        true,
      );
    }

    const unaccounted = await this.db
      .update(aiBatchItems)
      .set({ state: "FAILED", failureReason: UNACCOUNTED_REASON })
      .where(
        and(
          eq(aiBatchItems.batchId, batchId),
          eq(aiBatchItems.state, "PENDING"),
        ),
      )
      .returning({ reference: aiBatchItems.reference });

    for (const item of unaccounted) {
      this.logger.error(
        `Batch ${batchId} finished at the provider with no result for item ${item.reference}`,
      );
      await this.ai.record(
        { feature, model, organizationId },
        "FAILED",
        null,
        UNACCOUNTED_REASON,
        true,
      );
    }

    await this.runReconcilers(batchId, feature);
    await this.closeIfSettled(batchId, feature, requestedBy);
  }

  private async runReconcilers(batchId: string, feature: string): Promise<void> {
    const settled = await this.db
      .select()
      .from(aiBatchItems)
      .where(
        and(
          eq(aiBatchItems.batchId, batchId),
          inArray(aiBatchItems.state, ["SUCCEEDED", "FAILED"]),
        ),
      );

    if (settled.length === 0) return;

    const reconciler = this.reconcilers.get(feature);

    for (const item of settled) {
      if (reconciler) {
        try {
          await reconciler({
            reference: item.reference,
            context: item.context,
            state: item.state === "SUCCEEDED" ? "SUCCEEDED" : "FAILED",
            text: item.resultText ?? "",
            structured: item.resultStructured ?? null,
            failureReason: item.failureReason,
          });
        } catch (error) {
          const attempts = (this.reconcileAttempts.get(item.itemId) ?? 0) + 1;
          this.logger.error(
            `Reconciler for ${feature} failed on ${item.reference} (attempt ${attempts} of ${MAX_RECONCILE_ATTEMPTS}): ${String(error)}`,
          );

          if (attempts < MAX_RECONCILE_ATTEMPTS) {
            this.reconcileAttempts.set(item.itemId, attempts);
            continue;
          }

          this.reconcileAttempts.delete(item.itemId);
          await this.db
            .update(aiBatchItems)
            .set({
              state: "RECONCILED",
              reconciledAt: this.clock.now(),
              failureReason:
                `Reconciler gave up after ${MAX_RECONCILE_ATTEMPTS} attempts: ${String(error)}`.slice(
                  0,
                  400,
                ),
            })
            .where(eq(aiBatchItems.itemId, item.itemId));
          continue;
        }
      }

      this.reconcileAttempts.delete(item.itemId);
      await this.db
        .update(aiBatchItems)
        .set({ state: "RECONCILED", reconciledAt: this.clock.now() })
        .where(eq(aiBatchItems.itemId, item.itemId));
    }
  }

  private async closeIfSettled(
    batchId: string,
    feature: string,
    requestedBy: string | null,
  ): Promise<void> {
    const items = await this.db
      .select({
        state: aiBatchItems.state,
        failureReason: aiBatchItems.failureReason,
      })
      .from(aiBatchItems)
      .where(eq(aiBatchItems.batchId, batchId));

    if (items.some((item) => item.state !== "RECONCILED")) return;

    const failed = items.filter((item) => item.failureReason !== null).length;
    const outcome: BatchOutcome = {
      succeeded: items.length - failed,
      failed,
    };

    const [closed] = await this.db
      .update(aiBatches)
      .set({ status: "COMPLETE", completedAt: this.clock.now() })
      .where(
        and(eq(aiBatches.batchId, batchId), eq(aiBatches.status, "SUBMITTED")),
      )
      .returning({ batchId: aiBatches.batchId });

    if (!closed) return;

    this.unpersistedReferences.delete(batchId);

    const completionCb = this.completionCallbacks.get(feature);
    if (!completionCb) return;

    try {
      await completionCb(requestedBy, outcome);
    } catch (error) {
      this.logger.error(
        `Completion callback for ${feature} failed: ${String(error)}`,
      );
    }
  }
}
