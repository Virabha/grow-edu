import { drizzle } from "drizzle-orm/postgres-js";
import { eq, isNull, or, sql } from "drizzle-orm";
import postgres from "postgres";

import * as schema from "../src/database/schema";
import { contentBlocksToRichDocument } from "../src/common/rich-document/from-content-blocks";

interface Outcome {
  table: string;
  converted: number;
  skipped: number;
  failed: Array<{ id: string; reason: string }>;
}

function connect() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set.");
  }
  const isLocal = ["localhost", "127.0.0.1"].includes(new URL(url).hostname);
  return postgres(url, {
    max: 1,
    ssl: isLocal ? false : { rejectUnauthorized: false },
    onnotice: () => undefined,
  });
}

async function migrateRichLessons(
  db: ReturnType<typeof drizzle<typeof schema>>,
  dryRun: boolean,
): Promise<Outcome> {
  const outcome: Outcome = {
    table: "rich_lesson_content",
    converted: 0,
    skipped: 0,
    failed: [],
  };

  const rows = await db
    .select({
      id: schema.richLessonContent.richContentId,
      blocks: schema.richLessonContent.blocks,
      blocksRich: schema.richLessonContent.blocksRich,
    })
    .from(schema.richLessonContent);

  for (const row of rows) {
    if (row.blocksRich !== null) {
      outcome.skipped += 1;
      continue;
    }
    try {
      const converted = contentBlocksToRichDocument(row.blocks ?? []);
      if (!dryRun) {
        await db
          .update(schema.richLessonContent)
          .set({ blocksRich: converted })
          .where(eq(schema.richLessonContent.richContentId, row.id));
      }
      outcome.converted += 1;
    } catch (error) {
      outcome.failed.push({ id: row.id, reason: (error as Error).message });
    }
  }

  return outcome;
}

async function migrateCodingProblems(
  db: ReturnType<typeof drizzle<typeof schema>>,
  dryRun: boolean,
): Promise<Outcome> {
  const outcome: Outcome = {
    table: "coding_problems",
    converted: 0,
    skipped: 0,
    failed: [],
  };

  const rows = await db
    .select({
      id: schema.codingProblems.problemId,
      statement: schema.codingProblems.statement,
      statementRich: schema.codingProblems.statementRich,
      constraintsText: schema.codingProblems.constraintsText,
      constraintsRich: schema.codingProblems.constraintsRich,
    })
    .from(schema.codingProblems)
    .where(
      or(
        isNull(schema.codingProblems.statementRich),
        isNull(schema.codingProblems.constraintsRich),
      ),
    );

  for (const row of rows) {
    try {
      const statementRich =
        row.statementRich ?? contentBlocksToRichDocument(row.statement ?? []);
      const constraintsRich =
        row.constraintsRich ??
        contentBlocksToRichDocument(row.constraintsText ?? []);

      if (!dryRun) {
        await db
          .update(schema.codingProblems)
          .set({ statementRich, constraintsRich })
          .where(eq(schema.codingProblems.problemId, row.id));
      }
      outcome.converted += 1;
    } catch (error) {
      outcome.failed.push({ id: row.id, reason: (error as Error).message });
    }
  }

  return outcome;
}

async function migrateEditorials(
  db: ReturnType<typeof drizzle<typeof schema>>,
  dryRun: boolean,
): Promise<Outcome> {
  const outcome: Outcome = {
    table: "coding_editorials",
    converted: 0,
    skipped: 0,
    failed: [],
  };

  const rows = await db
    .select({
      id: schema.codingEditorials.editorialId,
      body: schema.codingEditorials.body,
      bodyRich: schema.codingEditorials.bodyRich,
    })
    .from(schema.codingEditorials)
    .where(isNull(schema.codingEditorials.bodyRich));

  for (const row of rows) {
    try {
      const bodyRich = contentBlocksToRichDocument(row.body ?? []);
      if (!dryRun) {
        await db
          .update(schema.codingEditorials)
          .set({ bodyRich })
          .where(eq(schema.codingEditorials.editorialId, row.id));
      }
      outcome.converted += 1;
    } catch (error) {
      outcome.failed.push({ id: row.id, reason: (error as Error).message });
    }
  }

  return outcome;
}

async function reverse(
  db: ReturnType<typeof drizzle<typeof schema>>,
): Promise<void> {
  await db.update(schema.richLessonContent).set({ blocksRich: null });
  await db
    .update(schema.codingProblems)
    .set({ statementRich: null, constraintsRich: null });
  await db.update(schema.codingEditorials).set({ bodyRich: null });
  console.log("Reversed: every rich column is null again. Blocks untouched.");
}

async function main(): Promise<void> {
  const dryRun = process.argv.includes("--dry-run");
  const shouldReverse = process.argv.includes("--reverse");

  const client = connect();
  const db = drizzle(client, { schema });

  try {
    await client.unsafe("select 1");

    if (shouldReverse) {
      await reverse(db);
      return;
    }

    const outcomes = [
      await migrateRichLessons(db, dryRun),
      await migrateCodingProblems(db, dryRun),
      await migrateEditorials(db, dryRun),
    ];

    let failures = 0;
    for (const outcome of outcomes) {
      console.log(
        `${outcome.table}: ${outcome.converted} converted, ` +
          `${outcome.skipped} already done, ${outcome.failed.length} failed`,
      );
      for (const failure of outcome.failed) {
        console.error(`  ${failure.id}: ${failure.reason}`);
      }
      failures += outcome.failed.length;
    }

    if (dryRun) console.log("Dry run: nothing was written.");
    if (failures > 0) process.exitCode = 1;
  } finally {
    await client.end({ timeout: 5 });
  }
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
