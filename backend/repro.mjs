import "dotenv/config";
import postgres from "postgres";
import { SignJWT } from "jose";

const sql = postgres(process.env.DATABASE_URL, { ssl: "require", max: 1 });
const [admin] = await sql`select user_id, email, role from users where role='PLATFORM_ADMIN' limit 1`;
const secret = new TextEncoder().encode(process.env.JWT_SECRET);
const token = await new SignJWT({ email: admin.email, sub: admin.user_id, role: admin.role })
  .setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("10m").sign(secret);
const H = { Authorization: `Bearer ${token}` };
const B = "961f216f-4b3a-422d-8389-342e97c37588";
const base = "https://grotutor.com/api";

const paths = [
  ["detail", `/batches/data-engineer`],
  ["sessions", `/batches/${B}/sessions`],
  ["announcements", `/batches/${B}/announcements`],
  ["resources", `/batches/${B}/resources`],
  ["doubts", `/batches/${B}/doubts`],
  ["quizzes", `/batches/${B}/quizzes`],
  ["my-progress", `/batches/${B}/my-progress`],
  ["curriculum", `/batches/${B}/curriculum`],
];

for (const [name, p] of paths) {
  const r = await fetch(base + p, { headers: H });
  const text = await r.text();
  let shape = text.slice(0, 150);
  try {
    const j = JSON.parse(text);
    shape = Array.isArray(j) ? `array[${j.length}] ${JSON.stringify(j[0] ?? null).slice(0,140)}` : JSON.stringify(j).slice(0,140);
  } catch {}
  console.log(`${name.padEnd(14)} ${String(r.status).padEnd(4)} ${shape}`);
}
await sql.end();
