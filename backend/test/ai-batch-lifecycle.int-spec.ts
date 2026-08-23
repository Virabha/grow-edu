import { INestApplication } from '@nestjs/common';
import { eq } from 'drizzle-orm';

import {
  AiBatchService,
  BATCH_RECONCILE_JOB,
  BatchOutcome,
  ReconciledItem,
} from '../src/ai/batch.service';
import { MODEL_PROVIDER, ModelRequest } from '../src/ai/model-provider';
import { aiBatches, aiBatchItems, aiModelCalls } from '../src/database/schema';
import { JOB_QUEUE } from '../src/jobs/job-queue';
import { InlineJobQueue } from '../src/jobs/inline-job-queue';
import { createTestApp } from './support/test-app';
import { createTestDatabase, truncateAll, TestDatabase } from './support/test-database';
import { TestClock } from './support/test-clock';
import { makeModelProvider, RecordingModelProvider } from './support/ai-factories';

const FEATURE = 'test.lifecycle';
const MODEL = 'claude-haiku-4-5';

describe('ai batch lifecycle', () => {
  let database: TestDatabase;
  let app: INestApplication;
  let provider: RecordingModelProvider;
  let queue: InlineJobQueue;
  let batches: AiBatchService;
  const clock = new TestClock();

  let seen: ReconciledItem[];

  beforeAll(async () => {
    database = await createTestDatabase();
    provider = makeModelProvider();
    app = await createTestApp(database, clock, [
      { token: MODEL_PROVIDER, value: provider },
    ]);
    queue = app.get<InlineJobQueue>(JOB_QUEUE);
    batches = app.get(AiBatchService);
  });

  afterAll(async () => {
    if (app) await app.close();
    if (database) await database.destroy();
  });

  beforeEach(async () => {
    clock.reset();
    await truncateAll(database);
    provider.calls = [];
    provider.batches = [];
    provider.failNext = false;
    provider.batchComplete = true;
    provider.batchOutcomeFor = () => 'SUCCEEDED';
    provider.structuredFor = () => ({ answer: 'ok' });
    seen = [];
    batches.registerReconciler(FEATURE, async (item) => {
      seen.push(item);
    });
    batches.registerCompletionCallback(FEATURE, async () => undefined);
  });

  function modelRequest(): ModelRequest {
    return {
      model: MODEL,
      feature: FEATURE,
      organizationId: null,
      cachedPrefix: 'cached instructions',
      volatileSuffix: 'the question',
      maxTokens: 256,
    };
  }

  async function submit(
    references: string[],
    requestedBy: string | null = null,
  ): Promise<string> {
    return batches.submit({
      feature: FEATURE,
      model: MODEL,
      organizationId: null,
      requestedBy,
      items: references.map((reference) => ({
        reference,
        request: modelRequest(),
        context: { reference },
      })),
    });
  }

  async function reconcile(): Promise<void> {
    await queue.enqueue(BATCH_RECONCILE_JOB, undefined);
  }

  async function itemsOf(batchId: string) {
    return database.db
      .select()
      .from(aiBatchItems)
      .where(eq(aiBatchItems.batchId, batchId));
  }

  async function batchRow(batchId: string) {
    const [row] = await database.db
      .select()
      .from(aiBatches)
      .where(eq(aiBatches.batchId, batchId));
    return row;
  }

  describe('an item the provider failed', () => {
    it('still reaches the reconciler, so the feature can record the failure', async () => {
      provider.batchOutcomeFor = () => 'FAILED';
      const batchId = await submit(['item-1']);

      await reconcile();

      expect(seen).toHaveLength(1);
      expect(seen[0].state).toBe('FAILED');
      expect(seen[0].reference).toBe('item-1');
      expect(seen[0].failureReason).toBe('item failed');
    });

    it('is settled rather than left behind in the batch', async () => {
      provider.batchOutcomeFor = () => 'FAILED';
      const batchId = await submit(['item-1']);

      await reconcile();

      const items = await itemsOf(batchId);
      expect(items[0].state).toBe('RECONCILED');
      expect((await batchRow(batchId)).status).toBe('COMPLETE');
    });
  });

  describe('an item the provider never returns', () => {
    it('is failed rather than polled for ever', async () => {
      provider.batchOutcomeFor = () => 'PENDING';
      const batchId = await submit(['item-1']);

      await reconcile();

      const items = await itemsOf(batchId);
      expect(items[0].state).toBe('RECONCILED');
      expect(items[0].failureReason).toContain('no result');
    });

    it('lets the batch close instead of holding it open', async () => {
      provider.batchOutcomeFor = () => 'PENDING';
      const batchId = await submit(['item-1']);

      await reconcile();

      expect((await batchRow(batchId)).status).toBe('COMPLETE');
    });

    it('tells the reconciler the item failed', async () => {
      provider.batchOutcomeFor = () => 'PENDING';
      await submit(['item-1']);

      await reconcile();

      expect(seen).toHaveLength(1);
      expect(seen[0].state).toBe('FAILED');
    });
  });

  describe('a reconciler that throws', () => {
    it('is retried on the next cycle rather than dropped', async () => {
      let attempts = 0;
      batches.registerReconciler(FEATURE, async (item) => {
        attempts += 1;
        if (attempts < 3) throw new Error('transient reconciler failure');
        seen.push(item);
      });

      const batchId = await submit(['item-1']);

      await reconcile();
      expect((await itemsOf(batchId))[0].state).toBe('SUCCEEDED');

      await reconcile();
      expect((await itemsOf(batchId))[0].state).toBe('SUCCEEDED');

      await reconcile();
      const items = await itemsOf(batchId);
      expect(items[0].state).toBe('RECONCILED');
      expect(items[0].failureReason).toBeNull();
      expect(attempts).toBe(3);
      expect(seen).toHaveLength(1);
    });

    it('does not re-bill the model call on each retry', async () => {
      let attempts = 0;
      batches.registerReconciler(FEATURE, async () => {
        attempts += 1;
        if (attempts < 3) throw new Error('transient reconciler failure');
      });

      await submit(['item-1']);

      await reconcile();
      await reconcile();
      await reconcile();

      const calls = await database.db
        .select()
        .from(aiModelCalls)
        .where(eq(aiModelCalls.feature, FEATURE));

      expect(calls).toHaveLength(1);
    });

    it('gives up after a bounded number of attempts instead of wedging the batch', async () => {
      batches.registerReconciler(FEATURE, async () => {
        throw new Error('permanent reconciler failure');
      });

      const batchId = await submit(['item-1']);

      await reconcile();
      await reconcile();
      await reconcile();

      const items = await itemsOf(batchId);
      expect(items[0].state).toBe('RECONCILED');
      expect(items[0].failureReason).toContain('gave up');
      expect((await batchRow(batchId)).status).toBe('COMPLETE');
    });
  });

  describe('the completion callback', () => {
    it('is told when nothing at all succeeded', async () => {
      provider.batchOutcomeFor = () => 'FAILED';
      let outcome: BatchOutcome | null = null;
      batches.registerCompletionCallback(FEATURE, async (_requestedBy, result) => {
        outcome = result;
      });

      await submit(['item-1', 'item-2']);
      await reconcile();

      expect(outcome).toEqual({ succeeded: 0, failed: 2 });
    });

    it('is told how much of a partly failed batch came back', async () => {
      provider.batchOutcomeFor = (ref) => (ref === 'item-1' ? 'FAILED' : 'SUCCEEDED');
      let outcome: BatchOutcome | null = null;
      batches.registerCompletionCallback(FEATURE, async (_requestedBy, result) => {
        outcome = result;
      });

      await submit(['item-1', 'item-2']);
      await reconcile();

      expect(outcome).toEqual({ succeeded: 1, failed: 1 });
    });

    it('fires once, not on every later reconcile cycle', async () => {
      let fired = 0;
      batches.registerCompletionCallback(FEATURE, async () => {
        fired += 1;
      });

      await submit(['item-1']);
      await reconcile();
      await reconcile();
      await reconcile();

      expect(fired).toBe(1);
    });

    it('does not fire while a reconciler is still being retried', async () => {
      let fired = 0;
      batches.registerCompletionCallback(FEATURE, async () => {
        fired += 1;
      });
      batches.registerReconciler(FEATURE, async () => {
        throw new Error('transient reconciler failure');
      });

      await submit(['item-1']);
      await reconcile();

      expect(fired).toBe(0);
    });
  });

  describe('a submission the provider rejects', () => {
    it('leaves no item stranded as pending', async () => {
      provider.failNext = true;
      const batchId = await submit(['item-1', 'item-2']);

      const items = await itemsOf(batchId);
      expect(items).toHaveLength(2);
      for (const item of items) {
        expect(item.state).not.toBe('PENDING');
      }
    });

    it('tells the reconciler so the feature can mark its own record failed', async () => {
      provider.failNext = true;
      await submit(['item-1']);

      expect(seen).toHaveLength(1);
      expect(seen[0].state).toBe('FAILED');
      expect(seen[0].failureReason).toContain('batch rejected');
    });

    it('marks the batch failed and records the attempt', async () => {
      provider.failNext = true;
      const batchId = await submit(['item-1']);

      expect((await batchRow(batchId)).status).toBe('FAILED');

      const calls = await database.db
        .select()
        .from(aiModelCalls)
        .where(eq(aiModelCalls.feature, FEATURE));

      expect(calls).toHaveLength(1);
      expect(calls[0].outcome).toBe('FAILED');
    });
  });

  describe('a batch the provider has not finished', () => {
    it('is left alone until the provider says it has ended', async () => {
      provider.batchComplete = false;
      const batchId = await submit(['item-1']);

      await reconcile();

      const items = await itemsOf(batchId);
      expect(items[0].state).toBe('PENDING');
      expect((await batchRow(batchId)).status).toBe('SUBMITTED');
      expect(seen).toHaveLength(0);
    });
  });

  describe('a successful item', () => {
    it('hands the reconciler the structured payload', async () => {
      provider.structuredFor = () => ({ answer: 'forty two' });
      await submit(['item-1']);

      await reconcile();

      expect(seen).toHaveLength(1);
      expect(seen[0].state).toBe('SUCCEEDED');
      expect(seen[0].structured).toEqual({ answer: 'forty two' });
      expect(seen[0].context).toEqual({ reference: 'item-1' });
    });

    it('is reconciled exactly once across repeated cycles', async () => {
      await submit(['item-1']);

      await reconcile();
      await reconcile();

      expect(seen).toHaveLength(1);
    });
  });
});
