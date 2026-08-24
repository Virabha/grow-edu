import { config } from "dotenv";
import { resolve } from "path";
import { drizzle } from "drizzle-orm/postgres-js";
import { and, eq, isNull } from "drizzle-orm";
import { blogPosts } from "../src/database/schema";
import {
  paragraph,
  type RichDocument,
} from "../src/common/rich-document/rich-document";

// eslint-disable-next-line @typescript-eslint/no-var-requires
const postgres = require("postgres");

config({ path: resolve(process.cwd(), ".env") });

const DATABASE_URL = process.env.DATABASE_URL;

function plainTextToRichDocument(text: string): RichDocument {
  const normalised = text.replace(/\r\n/g, "\n").trim();
  if (!normalised) return [paragraph("")];

  return normalised
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => paragraph(block.replace(/\n/g, " ")));
}

async function main() {
  if (!DATABASE_URL) throw new Error("DATABASE_URL is required");
  const dryRun = process.argv.includes("--dry-run");

  const sql = postgres(DATABASE_URL);
  const db = drizzle(sql);

  const pending = await db
    .select({ id: blogPosts.id, title: blogPosts.title, content: blogPosts.content })
    .from(blogPosts)
    .where(and(isNull(blogPosts.contentRich), eq(blogPosts.isDeleted, false)));

  console.log(`${pending.length} post(s) need conversion`);

  for (const post of pending) {
    const rich = plainTextToRichDocument(post.content ?? "");
    console.log(`  ${dryRun ? "[dry-run] " : ""}${post.title} -> ${rich.length} paragraph(s)`);
    if (dryRun) continue;
    await db
      .update(blogPosts)
      .set({ contentRich: rich, updatedAt: new Date() })
      .where(eq(blogPosts.id, post.id));
  }

  await sql.end();
  console.log(
    dryRun
      ? "\nDry run complete — nothing written."
      : "\nConversion complete. The legacy `content` column is left untouched as a backup.",
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
