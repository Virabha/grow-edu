import "dotenv/config";
import * as fs from "fs";
import * as path from "path";
import postgres from "postgres";

const STATEMENT_BREAKPOINT = "--> statement-breakpoint";
const MANUAL_DIR = path.join(process.cwd(), "migrations-tenancy", "manual");

const from = Number.parseInt(process.argv[2] ?? "", 10);
const dryRun = process.argv.includes("--dry-run");

if (!Number.isFinite(from)) {
  console.error("Usage: node scripts/apply-manual-from.mjs <ordinal> [--dry-run]");
  process.exit(1);
}

function filesFrom(ordinal) {
  return fs
    .readdirSync(MANUAL_DIR)
    .filter((file) => file.endsWith(".sql"))
    .filter((file) => {
      const n = Number.parseInt(file.slice(0, 4), 10);
      return Number.isFinite(n) && n >= ordinal;
    })
    .sort();
}

function statementsIn(file) {
  return fs
    .readFileSync(path.join(MANUAL_DIR, file), "utf8")
    .split(STATEMENT_BREAKPOINT)
    .map((statement) => statement.trim())
    .filter((statement) => statement.length > 0);
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}

const { hostname, pathname } = new URL(url);
const isLocal = ["localhost", "127.0.0.1"].includes(hostname);

console.log(`host: ${hostname}`);
console.log(`database: ${pathname.slice(1)}`);
console.log(dryRun ? "dry run — nothing will be written\n" : "");

const files = filesFrom(from);
if (files.length === 0) {
  console.log("nothing to apply");
  process.exit(0);
}

const client = postgres(url, {
  max: 1,
  ssl: isLocal ? false : { rejectUnauthorized: false },
  onnotice: () => undefined,
});

let applied = 0;
let failed = 0;

try {
  for (const file of files) {
    const statements = statementsIn(file);
    if (dryRun) {
      console.log(`${file}: ${statements.length} statements`);
      continue;
    }

    for (const statement of statements) {
      try {
        await client.unsafe(statement).simple();
      } catch (error) {
        failed += 1;
        console.error(`${file} failed: ${error.message}`);
        console.error(`--- statement ---\n${statement.slice(0, 300)}`);
      }
    }
    applied += 1;
    console.log(`applied ${file}`);
  }
} finally {
  await client.end({ timeout: 5 });
}

if (!dryRun) {
  console.log(`\n${applied} files applied, ${failed} statements failed`);
}
if (failed > 0) process.exitCode = 1;
