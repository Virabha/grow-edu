import { and, eq, inArray, isNull } from 'drizzle-orm';

import {
  batchEnrollments,
  corporateContractBatches,
  corporateSeatBatchGrants,
} from '../database/schema';
import { Transaction } from '../database/transaction';

type PriorEnrollment = {
  status: typeof batchEnrollments.$inferSelect['status'];
  source: typeof batchEnrollments.$inferSelect['source'];
  accessEndsAt: Date | null;
};

export type GrantContractBatchesArgs = {
  contractId: string;
  batchIds: string[];
  userIds: string[];
  accessEndsAt: Date;
  now?: Date;
};

export async function contractBatchIds(
  tx: Transaction,
  contractId: string,
): Promise<string[]> {
  const rows = await tx
    .select({ batchId: corporateContractBatches.batchId })
    .from(corporateContractBatches)
    .where(eq(corporateContractBatches.contractId, contractId));
  return rows.map((r) => r.batchId);
}

function key(userId: string, batchId: string): string {
  return `${userId}\u0000${batchId}`;
}

export async function grantContractBatches(
  tx: Transaction,
  args: GrantContractBatchesArgs,
): Promise<void> {
  const batchIds = [...new Set(args.batchIds)];
  const userIds = [...new Set(args.userIds)];
  if (batchIds.length === 0 || userIds.length === 0) return;

  const existing = await tx
    .select({
      userId: batchEnrollments.userId,
      batchId: batchEnrollments.batchId,
      status: batchEnrollments.status,
      source: batchEnrollments.source,
      accessEndsAt: batchEnrollments.accessEndsAt,
    })
    .from(batchEnrollments)
    .where(
      and(
        inArray(batchEnrollments.userId, userIds),
        inArray(batchEnrollments.batchId, batchIds),
      ),
    );

  const priorByUserBatch = new Map<string, PriorEnrollment>(
    existing.map((row) => [
      key(row.userId, row.batchId),
      {
        status: row.status,
        source: row.source,
        accessEndsAt: row.accessEndsAt,
      },
    ]),
  );

  const liveGrants = await tx
    .select({
      userId: corporateSeatBatchGrants.userId,
      batchId: corporateSeatBatchGrants.batchId,
    })
    .from(corporateSeatBatchGrants)
    .where(
      and(
        inArray(corporateSeatBatchGrants.userId, userIds),
        inArray(corporateSeatBatchGrants.batchId, batchIds),
        isNull(corporateSeatBatchGrants.revokedAt),
      ),
    );

  const alreadyCovered = new Set(
    liveGrants.map((g) => key(g.userId, g.batchId)),
  );

  const now = args.now ?? new Date();

  const pairs = userIds.flatMap((userId) =>
    batchIds.map((batchId) => ({ userId, batchId })),
  );

  await tx
    .insert(batchEnrollments)
    .values(
      pairs.map(({ userId, batchId }) => ({
        batchId,
        userId,
        status: 'ACTIVE' as const,
        source: 'CORPORATE_SEAT' as const,
        accessEndsAt: args.accessEndsAt,
      })),
    )
    .onConflictDoUpdate({
      target: [batchEnrollments.batchId, batchEnrollments.userId],
      set: {
        status: 'ACTIVE',
        source: 'CORPORATE_SEAT',
        accessEndsAt: args.accessEndsAt,
        updatedAt: now,
      },
    });

  await tx
    .insert(corporateSeatBatchGrants)
    .values(
      pairs.map(({ userId, batchId }) => {
        const pairKey = key(userId, batchId);
        const isBaseline = !alreadyCovered.has(pairKey);
        const prior = isBaseline ? priorByUserBatch.get(pairKey) : undefined;
        return {
          contractId: args.contractId,
          batchId,
          userId,
          isBaseline,
          priorStatus: prior?.status ?? null,
          priorSource: prior?.source ?? null,
          priorAccessEndsAt: prior?.accessEndsAt ?? null,
          grantedAt: now,
        };
      }),
    )
    .onConflictDoNothing();
}
