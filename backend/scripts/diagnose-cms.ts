import { config } from "dotenv";
import { resolve } from "path";

// eslint-disable-next-line @typescript-eslint/no-var-requires
const postgres = require("postgres");

config({ path: resolve(process.cwd(), ".env") });

const DATABASE_URL = process.env.DATABASE_URL;

const TARGETS: { table: string; label: string }[] = [
  { table: "banners", label: "Banners" },
  { table: "faqs", label: "FAQs" },
  { table: "why_choose_us", label: "Why Choose Us" },
  { table: "testimonials", label: "Testimonials" },
  { table: "brands", label: "Brands" },
  { table: "social_links", label: "Social Links" },
  { table: "menu_items", label: "Menu Items" },
  { table: "home_sections", label: "Home Sections" },
  { table: "blog_categories", label: "Blog Categories" },
  { table: "blog_posts", label: "Blog Posts" },
];

async function main() {
  if (!DATABASE_URL) throw new Error("DATABASE_URL is required");
  const sql = postgres(DATABASE_URL);

  const existing = await sql`
    SELECT table_name FROM information_schema.tables
    WHERE table_schema = 'public'
  `;
  const present = new Set(existing.map((r: { table_name: string }) => r.table_name));

  console.log("\n=== CMS VISIBILITY DIAGNOSTIC (read-only) ===\n");

  for (const { table, label } of TARGETS) {
    if (!present.has(table)) {
      console.log(`${label.padEnd(18)} TABLE MISSING`);
      continue;
    }

    const cols = await sql`
      SELECT column_name FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = ${table}
    `;
    const colNames = new Set(cols.map((c: { column_name: string }) => c.column_name));

    const [{ total }] = await sql`SELECT count(*)::int AS total FROM ${sql(table)}`;

    if (colNames.has("is_active")) {
      const [{ active }] = await sql`
        SELECT count(*)::int AS active FROM ${sql(table)} WHERE is_active = true
      `;
      const hidden = total - active;
      const flag = total > 0 && active === 0 ? "  <-- ALL HIDDEN FROM PUBLIC SITE" : hidden > 0 ? `  <-- ${hidden} hidden` : "";
      console.log(`${label.padEnd(18)} total=${String(total).padEnd(4)} visible=${String(active).padEnd(4)}${flag}`);
    } else if (colNames.has("visible")) {
      const [{ vis }] = await sql`
        SELECT count(*)::int AS vis FROM ${sql(table)} WHERE visible = true
      `;
      console.log(`${label.padEnd(18)} total=${String(total).padEnd(4)} visible=${String(vis).padEnd(4)}`);
    } else if (colNames.has("status")) {
      const [{ pub }] = await sql`
        SELECT count(*)::int AS pub FROM ${sql(table)} WHERE status = 'PUBLISHED'
      `;
      console.log(`${label.padEnd(18)} total=${String(total).padEnd(4)} published=${String(pub).padEnd(4)}`);
    } else {
      console.log(`${label.padEnd(18)} total=${String(total).padEnd(4)}`);
    }
  }

  if (present.has("menu_items") && present.has("menus")) {
    const byMenu = await sql`
      SELECT m.key, count(i.item_id)::int AS n
      FROM menus m
      LEFT JOIN menu_items i ON i.menu_id = m.menu_id
      GROUP BY m.key
      ORDER BY m.key
    `;
    console.log("\n--- menu items by menu key ---");
    if (byMenu.length === 0) console.log("(no menus defined)");
    for (const m of byMenu) console.log(`  ${String(m.key).padEnd(14)} ${m.n}`);
  }

  if (present.has("site_settings")) {
    const keys = await sql`SELECT key FROM site_settings ORDER BY key`;
    console.log("\n--- site_settings keys ---");
    if (keys.length === 0) console.log("(none)");
    for (const k of keys) console.log(`  ${k.key}`);
  }

  if (present.has("blog_posts")) {
    const [{ withcat }] = await sql`
      SELECT count(*)::int AS withcat FROM blog_posts WHERE category_id IS NOT NULL
    `;
    const [{ totalposts }] = await sql`SELECT count(*)::int AS totalposts FROM blog_posts`;
    console.log(`\n--- blog posts with a category attached: ${withcat} of ${totalposts} ---`);
  }

  await sql.end();
  console.log("");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
