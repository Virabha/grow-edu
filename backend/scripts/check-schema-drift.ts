import "dotenv/config";

import { getTableColumns, getTableName, is } from "drizzle-orm";
import { PgTable, getTableConfig } from "drizzle-orm/pg-core";

import postgres = require("postgres");

import * as schema from "../src/database/schema";

interface DbConstraint {
  table_name: string;
  conname: string;
  cols: string;
}

interface DbColumn {
  table_name: string;
  column_name: string;
  is_nullable: string;
  column_default: string | null;
}

async function main(): Promise<void> {
  const url = process.env["DATABASE_URL"];
  if (!url) {
    console.error("DATABASE_URL is not set");
    process.exit(1);
  }

  const sql = postgres(url, { max: 1 });

  try {
    const dbColumns = await sql<DbColumn[]>`
      select table_name, column_name, is_nullable, column_default
        from information_schema.columns
       where table_schema = 'public'
    `;

    const byTable = new Map<string, DbColumn[]>();
    for (const col of dbColumns) {
      const list = byTable.get(col.table_name);
      if (list) list.push(col);
      else byTable.set(col.table_name, [col]);
    }

    const dbConstraints = await sql<DbConstraint[]>`
      select cl.relname as table_name,
             c.conname,
             (select string_agg(a.attname, ',' order by k.ord)
                from unnest(c.conkey) with ordinality k(attnum, ord)
                join pg_attribute a on a.attrelid = cl.oid and a.attnum = k.attnum) as cols
        from pg_constraint c
        join pg_class cl on cl.oid = c.conrelid
        join pg_namespace n on n.oid = cl.relnamespace
       where n.nspname = 'public' and c.contype = 'u'
      union
      select cl.relname as table_name,
             ic.relname as conname,
             (select string_agg(a.attname, ',' order by k.ord)
                from unnest(i.indkey) with ordinality k(attnum, ord)
                join pg_attribute a on a.attrelid = cl.oid and a.attnum = k.attnum) as cols
        from pg_index i
        join pg_class cl on cl.oid = i.indrelid
        join pg_class ic on ic.oid = i.indexrelid
        join pg_namespace n on n.oid = cl.relnamespace
       where n.nspname = 'public' and i.indisunique and not i.indisprimary
    `;

    const uniquesByTable = new Map<string, Set<string>>();
    for (const con of dbConstraints) {
      const set = uniquesByTable.get(con.table_name) ?? new Set<string>();
      set.add(con.cols);
      uniquesByTable.set(con.table_name, set);
    }

    const missingUniques: string[] = [];
    const missingInDb: string[] = [];
    const breakingInDb: string[] = [];
    const missingTables: string[] = [];
    let checked = 0;

    for (const value of Object.values(schema)) {
      if (!is(value, PgTable)) continue;

      const tableName = getTableName(value);
      const declared = getTableColumns(value);
      const actual = byTable.get(tableName);

      if (!actual) {
        missingTables.push(tableName);
        continue;
      }
      checked++;

      const actualNames = new Set(actual.map((c) => c.column_name));
      const declaredNames = new Set<string>();

      for (const column of Object.values(declared)) {
        declaredNames.add(column.name);
        if (!actualNames.has(column.name)) {
          missingInDb.push(`${tableName}.${column.name}`);
        }
      }

      const declaredUniques = getTableConfig(value).uniqueConstraints;
      const actualUniques = uniquesByTable.get(tableName) ?? new Set<string>();
      for (const unique of declaredUniques) {
        const key = unique.columns.map((c) => c.name).join(",");
        if (!actualUniques.has(key)) {
          missingUniques.push(`${tableName} UNIQUE(${key})`);
        }
      }

      for (const col of actual) {
        if (declaredNames.has(col.column_name)) continue;
        if (col.is_nullable === "NO" && col.column_default === null) {
          breakingInDb.push(`${tableName}.${col.column_name}`);
        }
      }
    }

    console.log(`checked ${checked} tables against the database\n`);

    if (missingTables.length > 0) {
      console.log(`\x1b[33m${missingTables.length} table(s) declared in the schema but absent from the database:\x1b[0m`);
      for (const t of missingTables) console.log(`  ${t}`);
      console.log("");
    }

    if (missingInDb.length > 0) {
      console.error(
        `\x1b[31m${missingInDb.length} column(s) exist in the ORM but NOT in the database.\x1b[0m`,
      );
      console.error("Any query selecting or inserting these fails at runtime with a 500:\n");
      for (const c of missingInDb) console.error(`  ${c}`);
      console.error("");
    }

    if (breakingInDb.length > 0) {
      console.error(
        `\x1b[31m${breakingInDb.length} column(s) are NOT NULL with no default in the database but are NOT declared in the ORM.\x1b[0m`,
      );
      console.error("Every INSERT omits them, so every insert fails:\n");
      for (const c of breakingInDb) console.error(`  ${c}`);
      console.error("");
    }

    if (missingUniques.length > 0) {
      console.error(
        `[31m${missingUniques.length} unique constraint(s) declared in the ORM but absent from the database.[0m`,
      );
      console.error(
        'onConflictDoUpdate targeting them fails with "no unique constraint matching ON CONFLICT":'+"\n",
      );
      for (const u of missingUniques) console.error(`  ${u}`);
      console.error("");
    }

    if (missingInDb.length === 0 && breakingInDb.length === 0 && missingUniques.length === 0) {
      console.log("\x1b[32mno drift: the ORM and the database agree on every column that matters\x1b[0m");
      return;
    }

    process.exit(1);
  } finally {
    await sql.end({ timeout: 5 });
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
