import 'dotenv/config';
import * as fs from 'fs';
import * as path from 'path';
import postgres = require('postgres');

const STATEMENT_BREAKPOINT = '--> statement-breakpoint';
const ROOT = path.join(__dirname, '..', '..');
const BASELINE_DIR = path.join(ROOT, 'drizzle-baseline');
const MANUAL_DIR = path.join(ROOT, 'migrations-tenancy', 'manual');

function sqlFilesIn(dir: string): string[] {
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .sort();
}

function statementsIn(dir: string, file: string): string[] {
  return fs
    .readFileSync(path.join(dir, file), 'utf8')
    .split(STATEMENT_BREAKPOINT)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

function isLocal(url: string): boolean {
  const { hostname } = new URL(url);
  return hostname === 'localhost' || hostname === '127.0.0.1';
}

async function applyDirectory(
  client: postgres.Sql,
  dir: string,
  label: string,
): Promise<void> {
  for (const file of sqlFilesIn(dir)) {
    for (const statement of statementsIn(dir, file)) {
      try {
        await client.unsafe(statement).simple();
      } catch (error) {
        throw new Error(
          `${label}/${file} failed: ${(error as Error).message}\n` +
            `--- statement ---\n${statement.slice(0, 400)}`,
        );
      }
    }
    console.log(`  applied ${label}/${file}`);
  }
}

async function main(): Promise<void> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set');
  }

  const client = postgres(connectionString, {
    max: 1,
    ssl: isLocal(connectionString) ? false : { rejectUnauthorized: false },
    onnotice: () => undefined,
  });

  try {
    await applyDirectory(client, BASELINE_DIR, 'baseline');
    await applyDirectory(client, MANUAL_DIR, 'manual');
  } finally {
    await client.end({ timeout: 5 });
  }

  console.log('migrations applied');
}

main().catch((err: unknown) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
