import { config } from "dotenv";
import { resolve } from "path";
const postgres = require("postgres");
config({ path: resolve(process.cwd(), ".env") });
const sql = postgres(process.env.DATABASE_URL!);
(async () => {
  const [menu] = await sql`SELECT menu_id FROM menus WHERE key='header' LIMIT 1`;
  console.log("header menu_id:", menu?.menu_id);
  try {
    await sql.begin(async (tx: any) => {
      const r = await tx`
        INSERT INTO menu_items (menu_id, label, url, display_order, open_in_new_tab, is_visible)
        VALUES (${menu.menu_id}, 'PROBE', '/probe', 0, false, true)
        RETURNING item_id`;
      console.log("INSERT OK ->", r[0].item_id);
      throw new Error("ROLLBACK_ON_PURPOSE");
    });
  } catch (e: any) {
    if (e.message === "ROLLBACK_ON_PURPOSE") console.log("rolled back cleanly: insert path is FINE");
    else console.log("INSERT FAILED ->", e.message, "| code:", e.code);
  }
  const [{ n }] = await sql`SELECT count(*)::int AS n FROM menu_items`;
  console.log("menu_items count after probe:", n);
  await sql.end();
})().catch(e => { console.error(e.message); process.exit(1); });
