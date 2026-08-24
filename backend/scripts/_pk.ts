import { config } from "dotenv";
import { resolve } from "path";
const postgres = require("postgres");
config({ path: resolve(process.cwd(), ".env") });
const sql = postgres(process.env.DATABASE_URL!);
(async () => {
  const rows = await sql`
    SELECT c.table_name, c.column_name, c.column_default
    FROM information_schema.columns c
    JOIN information_schema.key_column_usage k
      ON k.table_name=c.table_name AND k.column_name=c.column_name AND k.table_schema=c.table_schema
    JOIN information_schema.table_constraints t
      ON t.constraint_name=k.constraint_name AND t.constraint_type='PRIMARY KEY'
    WHERE c.table_schema='public'
      AND c.table_name IN ('menu_items','menus','banners','faqs','why_choose_us','testimonials','brands','social_links','home_sections','blog_posts','blog_categories')
    ORDER BY c.table_name`;
  console.log("=== PK defaults ===");
  for (const r of rows) console.log(`  ${String(r.table_name).padEnd(18)} ${String(r.column_name).padEnd(16)} default=${r.column_default ?? "*** NONE ***"}`);
  await sql.end();
})().catch(e => { console.error(e.message); process.exit(1); });
