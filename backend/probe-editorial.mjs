import "dotenv/config";
import postgres from "postgres";
import { SignJWT } from "jose";

const sql = postgres(process.env.DATABASE_URL, { ssl: "require", max: 1 });
const [admin] = await sql`select user_id, email, role from users where role='PLATFORM_ADMIN' limit 1`;
const problems = await sql`select problem_id, title, status from coding_problems where is_deleted=false limit 5`;
const editorials = await sql`select problem_id, model_solution_language, time_complexity from coding_editorials limit 5`;

console.log("admin:", admin?.email);
console.log("problems:", problems);
console.log("editorials:", editorials);

if (admin && problems.length > 0) {
  const secret = new TextEncoder().encode(process.env.JWT_SECRET);
  const token = await new SignJWT({ email: admin.email, sub: admin.user_id, role: admin.role })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("10m")
    .sign(secret);

  const target = editorials[0]?.problem_id ?? problems[0].problem_id;
  const res = await fetch(`http://localhost:4000/coding/problems/${target}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const body = await res.json();
  console.log("\nGET", target, "status:", res.status);
  console.log("keys:", Object.keys(body));
  console.log("has 'editorial' key?", Object.prototype.hasOwnProperty.call(body, "editorial"));
  console.log("statementRich:", JSON.stringify(body.statementRich)?.slice(0, 300));
  console.log("constraintsRich:", JSON.stringify(body.constraintsRich)?.slice(0, 200));
}
await sql.end();
