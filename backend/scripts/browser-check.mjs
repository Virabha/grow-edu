import "dotenv/config";
import { randomUUID, createHmac } from "node:crypto";
import { execSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import bcrypt from "bcrypt";
import postgres from "postgres";
import { chromium } from "playwright";

const API = process.env.API ?? "http://127.0.0.1:4000";
const ADMIN_URL = process.env.ADMIN_URL ?? "http://127.0.0.1:6001";
const LEARNER_URL = process.env.LEARNER_URL ?? "http://127.0.0.1:6002";

const PASSWORD = "browser-check-Passw0rd!";
const ADMIN_EMAIL = "browser-check-admin@grotutor.local";
const LEARNER_EMAIL = "browser-check-learner@grotutor.local";
const TOTP_SECRET = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function fromBase32(input) {
  let bits = 0;
  let value = 0;
  const bytes = [];
  for (const char of input.replace(/=+$/, "").toUpperCase()) {
    const index = BASE32.indexOf(char);
    if (index === -1) continue;
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

function totpCode(secret) {
  const counter = Math.floor(Date.now() / 1000 / 30);
  const buffer = Buffer.alloc(8);
  buffer.writeUInt32BE(Math.floor(counter / 2 ** 32), 0);
  buffer.writeUInt32BE(counter >>> 0, 4);
  const digest = createHmac("sha1", fromBase32(secret)).update(buffer).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const binary =
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff);
  return String(binary % 1_000_000).padStart(6, "0");
}

const results = [];

function record(area, name, pass, detail = "") {
  results.push({ area, name, pass, detail });
  const tag = pass ? "\x1b[32mPASS\x1b[0m" : "\x1b[31mFAIL\x1b[0m";
  console.log(`  ${tag}  ${name}${detail ? `  \x1b[2m${detail}\x1b[0m` : ""}`);
}

function connect() {
  const url = (process.env.DATABASE_URL ?? "").replace("-pooler", "");
  if (!url) throw new Error("DATABASE_URL is not set");
  const local = /localhost|127\.0\.0\.1/.test(url);
  return postgres(url, {
    max: 1,
    ssl: local ? false : { rejectUnauthorized: false },
    onnotice: () => undefined,
  });
}

async function ensureAccounts(sql) {
  const hash = await bcrypt.hash(PASSWORD, 4);

  for (const [email, role] of [
    [ADMIN_EMAIL, "PLATFORM_ADMIN"],
    [LEARNER_EMAIL, "LEARNER"],
  ]) {
    const existing = await sql`select user_id from users where email = ${email}`;
    let userId = existing[0]?.user_id;
    if (!userId) {
      userId = randomUUID();
      await sql`
        insert into users (user_id, email, password, role, email_verified)
        values (${userId}, ${email}, ${hash}, ${role}, true)
      `;
    } else {
      await sql`
        update users set password = ${hash}, role = ${role},
          email_verified = true, suspended_at = null
        where user_id = ${userId}
      `;
    }

    await sql`delete from user_devices where user_id = ${userId}`;
    await sql`delete from second_factor_challenges where user_id = ${userId}`;

    if (role === "PLATFORM_ADMIN") {
      await sql`delete from user_second_factors where user_id = ${userId}`;
      await sql`
        insert into user_second_factors
          (second_factor_id, user_id, secret, confirmed_at, recovery_codes)
        values (${randomUUID()}, ${userId}, ${TOTP_SECRET}, now(), ${sql.json([])})
      `;
    }
  }
}

const VIDEO = join(tmpdir(), "groedu-browser-check", "clip.mp4");

function ensureVideo() {
  if (existsSync(VIDEO)) return true;
  try {
    mkdirSync(join(VIDEO, ".."), { recursive: true });
    execSync(
      `ffmpeg -y -f lavfi -i testsrc=duration=3:size=320x180:rate=15 ` +
        `-f lavfi -i sine=frequency=440:duration=3 ` +
        `-c:v libx264 -pix_fmt yuv420p -c:a aac -shortest "${VIDEO}"`,
      { stdio: "ignore" },
    );
    return existsSync(VIDEO);
  } catch {
    return false;
  }
}

async function seedVideoLesson(sql) {
  const batchId = randomUUID();
  const subjectId = randomUUID();
  const lessonId = randomUUID();
  const slug = `browser-check-${String(Date.now()).slice(-8)}`;
  const start = new Date();
  const end = new Date(Date.now() + 365 * 86_400_000);

  await sql`
    insert into batches
      (batch_id, title, slug, price, start_date, end_date, delivery_mode, status)
    values
      (${batchId}, ${"Browser check course"}, ${slug}, 0, ${start}, ${end},
       ${"RECORDED"}, ${"DRAFT"})
  `;
  await sql`
    insert into batch_subjects (subject_id, batch_id, name, display_order)
    values (${subjectId}, ${batchId}, ${"Section one"}, 1)
  `;
  await sql`
    insert into lessons (lesson_id, subject_id, title, type, "order", status)
    values (${lessonId}, ${subjectId}, ${"Upload target"}, ${"VIDEO"}, 1, ${"DRAFT"})
  `;
  await sql`
    insert into subject_lessons (subject_id, lesson_id, "order")
    values (${subjectId}, ${lessonId}, 1)
  `;

  return { batchId, subjectId, lessonId, slug };
}

async function deleteBunnyVideo(videoId) {
  const library = process.env.BUNNY_STREAM_LIBRARY_ID;
  const key = process.env.BUNNY_STREAM_API_KEY;
  if (!library || !key) return false;
  const response = await fetch(
    `https://video.bunnycdn.com/library/${library}/videos/${videoId}`,
    { method: "DELETE", headers: { AccessKey: key } },
  ).catch(() => null);
  return response !== null && (response.ok || response.status === 404);
}

async function dropVideoLesson(sql, fixture) {
  if (!fixture) return;

  const jobs = await sql`
    select job_id from video_encoding_jobs where batch_id = ${fixture.batchId}
  `;
  for (const job of jobs) {
    const removed = await deleteBunnyVideo(job.job_id);
    console.log(
      `  \x1b[2mbunny video ${job.job_id} ${removed ? "deleted" : "NOT deleted — remove it manually"}\x1b[0m`,
    );
  }

  await sql`delete from video_encoding_jobs where batch_id = ${fixture.batchId}`;
  await sql`delete from subject_lessons where subject_id = ${fixture.subjectId}`;
  await sql`delete from lessons where lesson_id = ${fixture.lessonId}`;
  await sql`delete from batch_subjects where batch_id = ${fixture.batchId}`;
  await sql`delete from batches where batch_id = ${fixture.batchId}`;
}

async function cleanup(sql) {
  for (const email of [ADMIN_EMAIL, LEARNER_EMAIL]) {
    const rows = await sql`select user_id from users where email = ${email}`;
    const userId = rows[0]?.user_id;
    if (!userId) continue;
    await sql`delete from user_second_factors where user_id = ${userId}`;
    await sql`delete from second_factor_challenges where user_id = ${userId}`;
    await sql`delete from user_devices where user_id = ${userId}`;
    await sql`delete from users where user_id = ${userId}`;
  }
}

function watch(page, sink) {
  page.on("console", (message) => {
    if (message.type() === "error") sink.console.push(message.text());
  });
  page.on("pageerror", (error) => sink.console.push(String(error)));
  page.on("response", (response) => {
    const status = response.status();
    const url = response.url();
    if (status >= 400 && !url.includes("favicon")) {
      sink.network.push(`${status} ${url}`);
    }
  });
}

async function visit(page, url, sink, area, label) {
  sink.console.length = 0;
  sink.network.length = 0;

  let status = 0;
  try {
    const response = await page.goto(url, {
      waitUntil: "domcontentloaded",
      timeout: 45000,
    });
    status = response?.status() ?? 0;
    await page.waitForTimeout(2500);
  } catch (error) {
    record(area, `${label} loads`, false, String(error).slice(0, 120));
    return false;
  }

  const body = await page.evaluate(() => document.body.innerText.slice(0, 4000));
  const crashed =
    /Application error|Unhandled Runtime Error|This page could not be found|500 -/i.test(
      body,
    );

  record(area, `${label} loads`, status < 400 && !crashed, `HTTP ${status}`);

  const apiErrors = sink.network.filter((entry) => !/_next|\.map/.test(entry));
  record(
    area,
    `${label} makes no failing API calls`,
    apiErrors.length === 0,
    apiErrors.slice(0, 3).join(" | "),
  );
  record(
    area,
    `${label} logs no console errors`,
    sink.console.length === 0,
    sink.console.slice(0, 2).join(" | ").slice(0, 160),
  );

  return status < 400 && !crashed;
}

async function checkVideoUpload(page, fixture) {
  if (!ensureVideo()) {
    record("admin", "video upload runs in the browser", false, "ffmpeg unavailable, not run");
    return;
  }

  const tus = { created: false, patched: false, status: 0, failure: "" };
  const onResponse = (response) => {
    const url = response.url();
    if (!url.includes("video.bunnycdn.com")) return;
    const method = response.request().method();
    const status = response.status();
    if (method === "POST") {
      tus.created = status === 201;
      tus.status = status;
      if (status !== 201) tus.failure = `POST ${status}`;
    }
    if (method === "PATCH") {
      if (status === 204) tus.patched = true;
      else tus.failure ||= `PATCH ${status}`;
    }
    if (method === "HEAD" && status >= 400) {
      tus.failure ||= `HEAD ${status} — resuming a session that was never created`;
    }
  };
  page.on("response", onResponse);

  try {
    await page.goto(`${ADMIN_URL}/admin/courses/${fixture.batchId}/edit`, {
      waitUntil: "domcontentloaded",
      timeout: 45000,
    });
    await page.waitForTimeout(3000);

    const curriculum = page.getByRole("tab", { name: /curriculum|content|lesson/i });
    if ((await curriculum.count()) > 0) {
      await curriculum.first().click();
      await page.waitForTimeout(2000);
    }

    const input = page.locator('input[type="file"][accept*="video"]');
    if ((await input.count()) === 0) {
      record("admin", "video upload control is reachable", false, "no video file input on the edit page");
      return;
    }
    record("admin", "video upload control is reachable", true);

    await input.first().setInputFiles(VIDEO);

    const deadline = Date.now() + 90_000;
    while (Date.now() < deadline && !tus.patched && !tus.failure) {
      await page.waitForTimeout(1500);
    }

    record(
      "admin",
      "browser creates a Bunny TUS session",
      tus.created,
      tus.failure || `POST ${tus.status}`,
    );
    record(
      "admin",
      "browser uploads the video bytes to Bunny",
      tus.patched,
      tus.failure || (tus.patched ? "PATCH 204" : "no PATCH observed"),
    );
  } catch (error) {
    record("admin", "video upload runs in the browser", false, String(error).slice(0, 140));
  } finally {
    page.off("response", onResponse);
  }
}

async function signInAdmin(page, sink) {
  await page.goto(`${ADMIN_URL}/login`, { waitUntil: "domcontentloaded" });
  await page.fill('input[type="email"], input[name="email"]', ADMIN_EMAIL);
  await page.fill('input[type="password"], input[name="password"]', PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForTimeout(3500);

  const otp = page.locator(
    'input[inputmode="numeric"], input[name="code"], input[maxlength="6"]',
  );
  if ((await otp.count()) > 0) {
    await otp.first().fill(totpCode(TOTP_SECRET));
    const submit = page.locator('button[type="submit"]');
    if ((await submit.count()) > 0) await submit.first().click();
    await page.waitForTimeout(4000);
  }

  const url = page.url();
  const signedIn = !/\/login/.test(url);
  record("admin", "admin signs in with password and TOTP", signedIn, url.slice(0, 90));
  return signedIn;
}

async function signInLearner(page) {
  await page.goto(`${LEARNER_URL}/login`, { waitUntil: "domcontentloaded" });
  await page.fill('input[type="email"], input[name="email"]', LEARNER_EMAIL);
  await page.fill('input[type="password"], input[name="password"]', PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForTimeout(4000);

  const url = page.url();
  const signedIn = !/\/login/.test(url);
  record("learner", "learner signs in", signedIn, url.slice(0, 90));
  return signedIn;
}

async function main() {
  console.log(`\n\x1b[1mBrowser check\x1b[0m  admin ${ADMIN_URL} · learner ${LEARNER_URL}\n`);

  const sql = connect();
  await ensureAccounts(sql);
  const fixture = await seedVideoLesson(sql);

  const browser = await chromium.launch();
  const sink = { console: [], network: [] };

  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    watch(page, sink);

    console.log("\x1b[1mAdmin\x1b[0m");
    if (await signInAdmin(page, sink)) {
      await visit(page, `${ADMIN_URL}/admin/dashboard`, sink, "admin", "dashboard");
      await visit(page, `${ADMIN_URL}/admin/batches`, sink, "admin", "batches list");
      await visit(page, `${ADMIN_URL}/admin/coding`, sink, "admin", "coding problems");
      await visit(page, `${ADMIN_URL}/admin/coding/new`, sink, "admin", "new coding problem");
      await visit(page, `${ADMIN_URL}/admin/courses/new`, sink, "admin", "course wizard");
      await visit(page, `${ADMIN_URL}/admin/settings`, sink, "admin", "settings");

      const groups = await page.evaluate(() =>
        Array.from(document.querySelectorAll("button[aria-expanded]")).length,
      );
      record("admin", "sidebar renders collapsible groups", groups > 0, `${groups} group(s)`);

      await checkVideoUpload(page, fixture);
    }

    const learnerContext = await browser.newContext();
    const learnerPage = await learnerContext.newPage();
    const learnerSink = { console: [], network: [] };
    watch(learnerPage, learnerSink);

    console.log("\n\x1b[1mLearner\x1b[0m");
    await visit(learnerPage, `${LEARNER_URL}/`, learnerSink, "learner", "landing");
    await visit(learnerPage, `${LEARNER_URL}/courses`, learnerSink, "learner", "courses catalog");

    if (await signInLearner(learnerPage)) {
      await visit(learnerPage, `${LEARNER_URL}/dashboard`, learnerSink, "learner", "dashboard");
      await visit(learnerPage, `${LEARNER_URL}/coding`, learnerSink, "learner", "coding practice");
      await visit(learnerPage, `${LEARNER_URL}/my-courses`, learnerSink, "learner", "my courses");
    }
  } finally {
    await browser.close();
    await dropVideoLesson(sql, fixture);
    await cleanup(sql);
    await sql.end({ timeout: 5 });
  }

  const passed = results.filter((r) => r.pass).length;
  const failed = results.length - passed;
  console.log(
    `\n\x1b[1m${passed}/${results.length} checks passed\x1b[0m` +
      (failed ? `  \x1b[31m${failed} failed\x1b[0m` : ""),
  );
  if (failed) {
    console.log("\nFailures:");
    for (const r of results.filter((x) => !x.pass)) {
      console.log(`  \x1b[31m·\x1b[0m [${r.area}] ${r.name}${r.detail ? `  (${r.detail})` : ""}`);
    }
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("\n\x1b[31mbrowser check failed\x1b[0m", err);
  process.exit(1);
});
