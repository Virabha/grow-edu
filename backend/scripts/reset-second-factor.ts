import "dotenv/config";
import { eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres = require("postgres");

import * as schema from "../src/database/schema";
import { userSecondFactors, users } from "../src/database/schema";

async function main() {
  const args = process.argv.slice(2);
  const listOnly = args.includes("--list");
  const emails = args
    .filter((arg) => !arg.startsWith("--"))
    .map((arg) => arg.trim().toLowerCase());

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set");
  }

  const client = postgres(connectionString, { max: 1 });
  const db = drizzle(client, { schema });

  try {
    const staff = await db
      .select({
        userId: users.userId,
        email: users.email,
        role: users.role,
        secondFactorId: userSecondFactors.secondFactorId,
        confirmedAt: userSecondFactors.confirmedAt,
        lastUsedAt: userSecondFactors.lastUsedAt,
      })
      .from(users)
      .leftJoin(userSecondFactors, eq(userSecondFactors.userId, users.userId))
      .where(inArray(users.role, ["PLATFORM_ADMIN", "INSTRUCTOR", "CORPORATE_ADMIN"]));

    if (listOnly || emails.length === 0) {
      for (const row of staff) {
        const state = row.secondFactorId
          ? row.confirmedAt
            ? `enrolled (confirmed ${row.confirmedAt.toISOString()}, last used ${row.lastUsedAt?.toISOString() ?? "never"})`
            : "setup started, not confirmed"
          : "no second factor";
        console.log(`${row.role.padEnd(16)} ${row.email.padEnd(36)} ${state}`);
      }
      if (emails.length === 0 && !listOnly) {
        console.log("\nPass one or more emails to reset them.");
      }
      return;
    }

    const targets = staff.filter((row) => emails.includes(row.email.toLowerCase()));
    const missing = emails.filter(
      (email) => !targets.some((row) => row.email.toLowerCase() === email),
    );
    if (missing.length > 0) {
      throw new Error(`No staff account for: ${missing.join(", ")}`);
    }

    for (const target of targets) {
      const deleted = await db
        .delete(userSecondFactors)
        .where(eq(userSecondFactors.userId, target.userId))
        .returning({ secondFactorId: userSecondFactors.secondFactorId });
      console.log(
        `${target.email}: ${deleted.length > 0 ? "second factor cleared" : "nothing to clear"}`,
      );
    }
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
