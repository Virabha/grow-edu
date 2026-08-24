import "dotenv/config";
import postgres from "postgres";
import { getTableConfig, PgTable } from "drizzle-orm/pg-core";
import * as schema from "./src/database/schema";

async function main(): Promise<void> {
  const url = process.env.DATABASE_URL ?? "";
  const sql = postgres(url, { ssl: "require", max: 1 });
  const cols = await sql<{ table_name: string; column_name: string }[]>`
    select table_name, column_name from information_schema.columns
    where table_schema = 'public'`;

  const have = new Map<string, Set<string>>();
  for (const c of cols) {
    if (!have.has(c.table_name)) have.set(c.table_name, new Set());
    have.get(c.table_name)?.add(c.column_name);
  }

  let drift = 0;
  for (const value of Object.values(schema)) {
    if (!(value instanceof PgTable)) continue;
    const cfg = getTableConfig(value);
    const dbCols = have.get(cfg.name);
    if (!dbCols) {
      console.log(`MISSING TABLE: ${cfg.name}`);
      drift++;
      continue;
    }
    for (const col of cfg.columns) {
      if (!dbCols.has(col.name)) {
        console.log(`MISSING COLUMN: ${cfg.name}.${col.name}`);
        drift++;
      }
    }
  }
  console.log(drift === 0 ? "no drift" : `${drift} drifted`);
  await sql.end();
}

void main();
