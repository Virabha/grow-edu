import { config } from "dotenv";
import { resolve } from "path";
const postgres = require("postgres");
config({ path: resolve(process.cwd(), ".env") });
const sql = postgres(process.env.DATABASE_URL!);
(async () => {
  const rows = await sql`
    SELECT table_name, column_name, is_nullable, column_default
    FROM information_schema.columns
    WHERE table_schema='public' AND column_name='organization_id'
    ORDER BY table_name`;
  console.log("=== organization_id across tables ===");
  let noDefault: string[] = [];
  for (const r of rows) {
    const d = r.column_default ?? "NONE";
    if (r.is_nullable === "NO" && !r.column_default) noDefault.push(r.table_name);
    console.log(`  ${String(r.table_name).padEnd(24)} null=${r.is_nullable}  default=${d}`);
  }
  console.log(`\n>>> NOT NULL with NO default (inserts will fail unless org set explicitly): ${noDefault.length}`);
  for (const t of noDefault) console.log(`    ${t}`);
  await sql.end();
})().catch(e => { console.error(e.message); process.exit(1); });
