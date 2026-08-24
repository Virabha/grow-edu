const jwt = require('jsonwebtoken');
const { Client } = require('pg');
require('dotenv').config();

(async () => {
  const c = new Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  const admin = await c.query(`select user_id, role from users where role='PLATFORM_ADMIN' and is_deleted=false limit 1`);
  const probs = await c.query(`select problem_id, title, status from coding_problems where is_deleted=false limit 5`);
  const eds = await c.query(`select problem_id, model_solution_language, time_complexity from coding_editorials limit 5`);
  console.log('admin:', admin.rows[0]);
  console.log('problems:', probs.rows);
  console.log('editorials:', eds.rows);
  await c.end();

  if (!admin.rows[0] || !probs.rows[0]) return;
  const token = jwt.sign(
    { sub: admin.rows[0].user_id, role: admin.rows[0].role },
    process.env.JWT_SECRET,
    { expiresIn: '10m' },
  );
  const res = await fetch(`http://localhost:4000/coding/problems/${probs.rows[0].problem_id}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const body = await res.json();
  console.log('\nGET status:', res.status);
  console.log('keys:', Object.keys(body));
  console.log('has editorial key?', Object.prototype.hasOwnProperty.call(body, 'editorial'));
  console.log('statementRich sample:', JSON.stringify(body.statementRich)?.slice(0, 200));
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
