import { config } from "dotenv";
import { resolve } from "path";
const postgres = require("postgres");
config({ path: resolve(process.cwd(), ".env") });
const sql = postgres(process.env.DATABASE_URL!);
(async () => {
  for (const t of ["menu_items", "menus", "home_sections", "brands", "social_links", "blog_posts", "blog_categories"]) {
    const cols = await sql`SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_schema='public' AND table_name=${t} ORDER BY ordinal_position`;
    console.log(`\n=== ${t} (${cols.length} cols) ===`);
    for (const c of cols) console.log(`  ${String(c.column_name).padEnd(24)} ${String(c.data_type).padEnd(26)} null=${c.is_nullable}`);
  }
  await sql.end();
})().catch(e => { console.error(e.message); process.exit(1); });
