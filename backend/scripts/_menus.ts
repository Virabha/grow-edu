import { config } from "dotenv";
import { resolve } from "path";
const postgres = require("postgres");
config({ path: resolve(process.cwd(), ".env") });
const sql = postgres(process.env.DATABASE_URL!);
(async () => {
  const m = await sql`SELECT menu_id, key, name FROM menus ORDER BY key`;
  console.log(`menus rows: ${m.length}`);
  for (const r of m) console.log(`  key=${String(r.key).padEnd(12)} id=${r.menu_id}  name=${r.name}`);
  const b = await sql`SELECT banner_id, title, is_active, display_order, updated_at FROM banners ORDER BY display_order`;
  console.log(`\nbanners rows: ${b.length}`);
  for (const r of b) console.log(`  ${String(r.title).slice(0,40).padEnd(42)} active=${r.is_active} updated=${r.updated_at?.toISOString?.() ?? r.updated_at}`);
  const f = await sql`SELECT question, is_active, updated_at FROM faqs ORDER BY display_order LIMIT 10`;
  console.log(`\nfaqs (first 10):`);
  for (const r of f) console.log(`  ${String(r.question).slice(0,50).padEnd(52)} active=${r.is_active} updated=${r.updated_at?.toISOString?.() ?? r.updated_at}`);
  await sql.end();
})().catch(e => { console.error(e.message); process.exit(1); });
