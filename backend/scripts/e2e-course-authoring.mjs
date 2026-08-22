import http from "node:http";
import https from "node:https";
import fs from "node:fs";
import { createHmac } from "node:crypto";
import { execSync } from "node:child_process";
import os from "node:os";
import path from "node:path";

const API = process.env.API ?? "http://127.0.0.1:6000";
const PASSWORD = "Password123!";
const TOTP_STORE = path.join(os.tmpdir(), "e2e-course-authoring-totp.json");

const results = [];
const created = { batchIds: [], tmpFiles: [] };

function record(name, pass, detail = "") {
  results.push({ name, pass, detail });
  const tag = pass ? "\x1b[32mPASS\x1b[0m" : "\x1b[31mFAIL\x1b[0m";
  console.log(`  ${tag}  ${name}${detail ? `  \x1b[2m${detail}\x1b[0m` : ""}`);
}

async function call(method, urlPath, { token, body } = {}) {
  const payload = body === undefined ? null : JSON.stringify(body);
  const url = new URL(API + urlPath);
  const opts = {
    hostname: url.hostname,
    port: url.port,
    path: url.pathname + url.search,
    method,
    headers: {
      "Content-Type": "application/json",
      ...(payload ? { "Content-Length": Buffer.byteLength(payload) } : {}),
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
  };
  return new Promise((resolve, reject) => {
    const req = http.request(opts, (res) => {
      let text = "";
      res.setEncoding("utf8");
      res.on("data", (c) => (text += c));
      res.on("end", () => {
        let data = null;
        if (text) {
          try { data = JSON.parse(text); } catch { data = text; }
        }
        resolve({ status: res.statusCode ?? 0, data });
      });
    });
    req.on("error", reject);
    if (payload) req.write(payload);
    req.end();
  });
}

function totpCode(base32Secret) {
  const ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const cleaned = base32Secret.replace(/=+$/, "").toUpperCase();
  let bits = 0;
  let value = 0;
  const bytes = [];
  for (const char of cleaned) {
    const idx = ALPHA.indexOf(char);
    if (idx < 0) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  const key = Buffer.from(bytes);
  const counter = Math.floor(Date.now() / 1000 / 30);
  const buf = Buffer.alloc(8);
  buf.writeUInt32BE(Math.floor(counter / 2 ** 32), 0);
  buf.writeUInt32BE(counter >>> 0, 4);
  const digest = createHmac("sha1", key).update(buf).digest();
  const off = digest[digest.length - 1] & 0x0f;
  const code =
    ((digest[off] & 0x7f) << 24) |
    ((digest[off + 1] & 0xff) << 16) |
    ((digest[off + 2] & 0xff) << 8) |
    (digest[off + 3] & 0xff);
  return String(code % 1_000_000).padStart(6, "0");
}

function loadTotpStore() {
  try { return JSON.parse(fs.readFileSync(TOTP_STORE, "utf8")); }
  catch { return {}; }
}

function saveTotpStore(store) {
  try { fs.writeFileSync(TOTP_STORE, JSON.stringify(store), "utf8"); }
  catch { /* best-effort */ }
}

async function login(email) {
  const store = loadTotpStore();
  for (let attempt = 0; attempt < 6; attempt++) {
    const r = await call("POST", "/auth/login", { body: { email, password: PASSWORD } });
    if (r.status === 429) {
      const waitMs = 15000 * (attempt + 1);
      console.log(`  \x1b[2mthrottled, waiting ${waitMs / 1000}s\x1b[0m`);
      await new Promise((res) => setTimeout(res, waitMs));
      continue;
    }

    const mfaCode = r.data?.code ?? null;

    if (!mfaCode) {
      const token = r.data?.accessToken ?? r.data?.access_token ?? r.data?.token ?? null;
      if (!token) throw new Error(`login failed for ${email}: ${r.status} ${JSON.stringify(r.data).slice(0, 200)}`);
      return { token, userId: r.data?.user?.userId ?? null };
    }

    if (mfaCode === "SECOND_FACTOR_SETUP_REQUIRED") {
      const secret = r.data?.setup?.secret ?? null;
      const setupToken = r.data?.setupToken ?? null;
      if (!secret || !setupToken) throw new Error(`2FA setup data missing for ${email}`);
      store[email] = secret;
      saveTotpStore(store);
      const code = totpCode(secret);
      const confirmRes = await call("POST", "/auth/login/second-factor/confirm", {
        body: { challengeToken: setupToken, code },
      });
      const token = confirmRes.data?.accessToken ?? confirmRes.data?.access_token ?? null;
      if (!token) throw new Error(`2FA confirm failed for ${email}: ${r.status} ${JSON.stringify(confirmRes.data).slice(0, 200)}`);
      return { token, userId: confirmRes.data?.user?.userId ?? null };
    }

    if (mfaCode === "SECOND_FACTOR_REQUIRED") {
      const challengeToken = r.data?.challengeToken ?? null;
      const secret = store[email] ?? null;
      if (!secret) {
        throw new Error(
          `No stored TOTP secret for ${email}. Delete ${TOTP_STORE} and re-run to re-enroll.`,
        );
      }
      const code = totpCode(secret);
      const sfRes = await call("POST", "/auth/login/second-factor", {
        body: { challengeToken, code },
      });
      const token = sfRes.data?.accessToken ?? sfRes.data?.access_token ?? null;
      if (!token) throw new Error(`2FA redemption failed for ${email}: ${JSON.stringify(sfRes.data).slice(0, 200)}`);
      return { token, userId: sfRes.data?.user?.userId ?? null };
    }

    throw new Error(`Unexpected login response for ${email}: code=${mfaCode} status=${r.status}`);
  }
  throw new Error(`login for ${email} still throttled after retries`);
}

async function httpsRequest(method, urlStr, { headers = {}, body } = {}) {
  const parsed = new URL(urlStr);
  const effectiveHeaders = { ...headers };
  if (body !== undefined) {
    effectiveHeaders["Content-Length"] = String(
      Buffer.isBuffer(body) ? body.length : Buffer.byteLength(body),
    );
  }
  const options = {
    hostname: parsed.hostname,
    port: Number(parsed.port) || 443,
    path: parsed.pathname + parsed.search,
    method,
    headers: effectiveHeaders,
  };
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      const chunks = [];
      res.on("data", (c) => chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c)));
      res.on("end", () =>
        resolve({
          status: res.statusCode ?? 0,
          headers: res.headers,
          body: Buffer.concat(chunks).toString("utf8"),
        }),
      );
    });
    req.on("error", reject);
    if (body !== undefined) req.write(body);
    req.end();
  });
}

const uniq = String(process.hrtime.bigint()).slice(-9);

async function main() {
  console.log(`\n\x1b[1mCourse authoring e2e\x1b[0m  ${API}\n`);
  console.log(`\x1b[2mTOTP store: ${TOTP_STORE}\x1b[0m\n`);

  console.log("\x1b[1mActors\x1b[0m");
  const admin = await login("superadmin@grotutor.com");
  record("admin logs in", !!admin.token);
  const instructor1 = await login("instructor1@grotutor.com");
  record("instructor1 logs in", !!instructor1.token);
  const instructor2 = await login("instructor2@grotutor.com");
  record("instructor2 logs in", !!instructor2.token);

  const startDate = new Date(Date.now() + 86400_000).toISOString();
  const endDate = new Date(Date.now() + 90 * 86400_000).toISOString();

  console.log("\n\x1b[1mInstructor creates RECORDED batch\x1b[0m");
  const instrBatchRes = await call("POST", "/batches", {
    token: instructor1.token,
    body: {
      title: `Course by Instructor ${uniq}`,
      slug: `course-instr-${uniq}`,
      description: "Instructor-created course for e2e testing.",
      price: 0,
      currency: "INR",
      startDate,
      endDate,
      language: "English",
      deliveryMode: "RECORDED",
    },
  });
  const instrBatchId = instrBatchRes.data?.batchId ?? null;
  if (instrBatchId) created.batchIds.push(instrBatchId);
  record(
    "instructor1 creates a RECORDED batch",
    instrBatchRes.status === 201 || instrBatchRes.status === 200,
    `status ${instrBatchRes.status}${instrBatchId ? "" : " — " + JSON.stringify(instrBatchRes.data).slice(0, 220)}`,
  );

  if (!instrBatchId) {
    console.log("\n\x1b[31mCannot continue without instructor batch id.\x1b[0m");
    return finish();
  }

  record(
    "instructor-created batch starts as DRAFT",
    instrBatchRes.data?.status === "DRAFT",
    `status=${instrBatchRes.data?.status}`,
  );
  record(
    "batch deliveryMode is RECORDED",
    instrBatchRes.data?.deliveryMode === "RECORDED",
    `deliveryMode=${instrBatchRes.data?.deliveryMode}`,
  );

  console.log("\n\x1b[1mAuto-assignment verification\x1b[0m");
  const instrListRes = await call("GET", `/batches/${instrBatchId}/instructors`);
  const instrRows = Array.isArray(instrListRes.data) ? instrListRes.data : [];
  const leadRow = instrRows.find(
    (r) => r.userId === instructor1.userId && r.role === "LEAD",
  );
  record(
    "instructor1 auto-assigned as LEAD",
    !!leadRow,
    `found: ${instrRows.map((r) => `${String(r.userId).slice(0, 8)}:${r.role}`).join(", ")}`,
  );

  console.log("\n\x1b[1mInstructor builds curriculum\x1b[0m");
  const subjRes = await call("POST", `/batches/${instrBatchId}/subjects`, {
    token: instructor1.token,
    body: { name: "Introduction", displayOrder: 1 },
  });
  const subjectId = subjRes.data?.subjectId ?? null;
  record("instructor1 adds a subject", subjRes.status < 300, `status ${subjRes.status}`);

  if (!subjectId) {
    console.log("\n\x1b[31mCannot continue without subject id.\x1b[0m");
    return finish();
  }

  const textLessonRes = await call("POST", `/batches/${instrBatchId}/lessons`, {
    token: instructor1.token,
    body: {
      subjectId,
      title: "Welcome lesson",
      type: "TEXT",
      order: 1,
      textContent: "Welcome to this course!",
    },
  });
  const textLessonId = textLessonRes.data?.lessonId ?? null;
  record("instructor1 adds a TEXT lesson", textLessonRes.status < 300, `status ${textLessonRes.status}`);

  const videoLessonRes = await call("POST", `/batches/${instrBatchId}/lessons`, {
    token: instructor1.token,
    body: {
      subjectId,
      title: "Video lesson 1",
      type: "VIDEO",
      order: 2,
    },
  });
  const videoLessonId = videoLessonRes.data?.lessonId ?? null;
  record("instructor1 adds a VIDEO lesson", videoLessonRes.status < 300, `status ${videoLessonRes.status}`);

  console.log("\n\x1b[1mApproval flow (text lesson)\x1b[0m");
  if (textLessonId) {
    const submitRes = await call(
      "PATCH",
      `/batches/${instrBatchId}/lessons/${textLessonId}`,
      { token: instructor1.token, body: { status: "PENDING_APPROVAL" } },
    );
    record(
      "instructor1 submits text lesson for approval",
      submitRes.status < 300 && submitRes.data?.status === "PENDING_APPROVAL",
      `status ${submitRes.status} lessonStatus=${submitRes.data?.status}`,
    );

    const mineRes = await call("GET", "/instructor/submissions", { token: instructor1.token });
    const mineItems = Array.isArray(mineRes.data) ? mineRes.data : [];
    record(
      "instructor1 sees own submission in /instructor/submissions",
      mineItems.some((i) => i.itemId === textLessonId),
      `count=${mineItems.length} status=${mineRes.status}`,
    );

    const queueRes = await call("GET", "/admin/approvals", { token: admin.token });
    const queueItems = Array.isArray(queueRes.data) ? queueRes.data : [];
    record(
      "admin sees lesson in /admin/approvals queue",
      queueItems.some((i) => i.itemId === textLessonId),
      `queue size=${queueItems.length} status=${queueRes.status}`,
    );

    const approveRes = await call(
      "POST",
      `/admin/approvals/lessons/${textLessonId}/approve`,
      { token: admin.token },
    );
    record(
      "admin approves the text lesson",
      approveRes.status < 300 && approveRes.data?.status === "READY",
      `status ${approveRes.status} lessonStatus=${approveRes.data?.status}`,
    );

    const mineAfterRes = await call("GET", "/instructor/submissions", { token: instructor1.token });
    const mineAfterItems = Array.isArray(mineAfterRes.data) ? mineAfterRes.data : [];
    const approvedItem = mineAfterItems.find((i) => i.itemId === textLessonId);
    record(
      "instructor1 sees approved status in own submissions",
      approvedItem?.status === "READY",
      `lessonStatus=${approvedItem?.status}`,
    );
  } else {
    record("text lesson approval skipped", false, "textLessonId was null");
  }

  console.log("\n\x1b[1mVideo upload — TUS auth\x1b[0m");
  let videoJobId = null;
  let tusAuth = null;
  let tusUploadUrl = null;

  if (videoLessonId) {
    const uploadAuthRes = await call("POST", "/video-encoding/create-upload", {
      token: instructor1.token,
      body: { batchId: instrBatchId, lessonId: videoLessonId, title: "Video lesson 1" },
    });
    tusAuth = uploadAuthRes.data?.tusAuth ?? null;
    tusUploadUrl = uploadAuthRes.data?.tusUploadUrl ?? null;
    videoJobId = uploadAuthRes.data?.videoId ?? null;
    record(
      "instructor1 gets TUS upload auth",
      (uploadAuthRes.status === 201 || uploadAuthRes.status === 200) && !!videoJobId,
      `status ${uploadAuthRes.status} videoId=${videoJobId ?? "null"}`,
    );

    if (tusAuth && tusUploadUrl && videoJobId) {
      console.log("\n\x1b[1mVideo upload — ffmpeg + TUS\x1b[0m");
      let mp4Data = null;
      try {
        const mp4Path = path.join(os.tmpdir(), `e2e-course-${uniq}.mp4`);
        created.tmpFiles.push(mp4Path);
        execSync(
          `ffmpeg -f lavfi -i "color=black:s=320x240:r=1" -t 1 -c:v libx264 -pix_fmt yuv420p -y "${mp4Path}"`,
          { stdio: "pipe" },
        );
        mp4Data = fs.readFileSync(mp4Path);
        record("ffmpeg generates test MP4", mp4Data.length > 0, `size=${mp4Data.length} bytes`);
      } catch (err) {
        record("ffmpeg generates test MP4", false, String(err).slice(0, 100));
      }

      if (mp4Data) {
        let tusLocation = null;
        try {
          const tusCreateRes = await httpsRequest("POST", tusUploadUrl, {
            headers: {
              "Tus-Resumable": "1.0.0",
              "Upload-Length": String(mp4Data.length),
              "Content-Length": "0",
              AuthorizationSignature: tusAuth.AuthorizationSignature,
              AuthorizationExpire: String(tusAuth.AuthorizationExpire),
              VideoId: tusAuth.VideoId,
              LibraryId: String(tusAuth.LibraryId),
            },
          });
          const rawLocation = tusCreateRes.headers?.location ?? null;
          if (rawLocation) {
            tusLocation = rawLocation.startsWith("http")
              ? rawLocation
              : `https://video.bunnycdn.com${rawLocation}`;
          }
          record(
            "TUS create-upload slot at Bunny",
            tusCreateRes.status === 201 && !!tusLocation,
            `status ${tusCreateRes.status} location=${tusLocation ?? "null"}`,
          );
        } catch (err) {
          record("TUS create-upload slot at Bunny", false, String(err).slice(0, 120));
        }

        if (tusLocation) {
          try {
            const tusUploadRes = await httpsRequest("PATCH", tusLocation, {
              headers: {
                "Tus-Resumable": "1.0.0",
                "Content-Type": "application/offset+octet-stream",
                "Upload-Offset": "0",
              },
              body: mp4Data,
            });
            record(
              "TUS video data uploaded to Bunny",
              tusUploadRes.status === 204 || tusUploadRes.status === 200,
              `status ${tusUploadRes.status}`,
            );
          } catch (err) {
            record("TUS video data uploaded to Bunny", false, String(err).slice(0, 120));
          }
        }
      }

      console.log("\n\x1b[1mVideo encoding — polling (max 3 min)\x1b[0m");
      let encodingStatus = "PROCESSING";
      const maxAttempts = 36;
      const pollIntervalMs = 5000;
      for (let i = 0; i < maxAttempts; i++) {
        await new Promise((res) => setTimeout(res, pollIntervalMs));
        try {
          const statusRes = await call(
            "GET",
            `/video-encoding/status/${videoJobId}`,
            { token: instructor1.token },
          );
          encodingStatus = statusRes.data?.status ?? "PROCESSING";
        } catch { /* keep last known status */ }
        if (encodingStatus === "COMPLETED" || encodingStatus === "FAILED") break;
        if (i % 6 === 5) {
          console.log(
            `  \x1b[2m  … encoding: ${encodingStatus} (${((i + 1) * pollIntervalMs) / 1000}s)\x1b[0m`,
          );
        }
      }
      record(
        "video encoding completes",
        encodingStatus === "COMPLETED",
        `final status=${encodingStatus}`,
      );

      if (encodingStatus === "COMPLETED") {
        const lessonDetailRes = await call(
          "GET",
          `/batches/${instrBatchId}/lessons/${videoLessonId}`,
          { token: instructor1.token },
        );
        const playbackUrl = lessonDetailRes.data?.playbackUrl ?? null;
        record(
          "lesson has signed playbackUrl after encoding",
          typeof playbackUrl === "string" && playbackUrl.includes("iframe.mediadelivery.net"),
          `playbackUrl=${String(playbackUrl).slice(0, 70)}`,
        );

        if (typeof playbackUrl === "string" && playbackUrl.startsWith("https://")) {
          try {
            const embedRes = await httpsRequest("GET", playbackUrl);
            record(
              "signed Bunny embed URL returns HTTP 200",
              embedRes.status === 200,
              `status ${embedRes.status}`,
            );
          } catch (err) {
            record("signed Bunny embed URL returns HTTP 200", false, String(err).slice(0, 80));
          }
        }

        const curriculumRes = await call(
          "GET",
          `/batches/${instrBatchId}/content`,
          { token: instructor1.token },
        );
        const currSubjects = Array.isArray(curriculumRes.data) ? curriculumRes.data : [];
        const allLessons = currSubjects.flatMap((s) =>
          Array.isArray(s.lessons) ? s.lessons : [],
        );
        record(
          "instructor1 sees encoded video lesson in curriculum",
          allLessons.some((l) => l.lessonId === videoLessonId),
          `lessons in curriculum: ${allLessons.length}`,
        );
      }
    }
  }

  console.log("\n\x1b[1mOwnership isolation — instructor2 cannot touch instructor1's batch\x1b[0m");
  const instr2SubjRes = await call("POST", `/batches/${instrBatchId}/subjects`, {
    token: instructor2.token,
    body: { name: "Unauthorized Subject", displayOrder: 99 },
  });
  record(
    "instructor2 cannot add subjects to instructor1's batch (403)",
    instr2SubjRes.status === 403,
    `status ${instr2SubjRes.status}`,
  );

  const instr2LessonRes = await call("POST", `/batches/${instrBatchId}/lessons`, {
    token: instructor2.token,
    body: { subjectId: subjectId, title: "Stolen lesson", type: "TEXT", order: 99 },
  });
  record(
    "instructor2 cannot add lessons to instructor1's batch (403)",
    instr2LessonRes.status === 403,
    `status ${instr2LessonRes.status}`,
  );

  if (videoLessonId) {
    const instr2UploadRes = await call("POST", "/video-encoding/create-upload", {
      token: instructor2.token,
      body: { batchId: instrBatchId, lessonId: videoLessonId, title: "Stolen upload" },
    });
    record(
      "instructor2 cannot get TUS auth for instructor1's lesson (403)",
      instr2UploadRes.status === 403,
      `status ${instr2UploadRes.status}`,
    );
  }

  console.log("\n\x1b[1mPublishing protection\x1b[0m");
  const instrPublishRes = await call("PATCH", `/batches/${instrBatchId}`, {
    token: instructor1.token,
    body: { status: "UPCOMING" },
  });
  record(
    "instructor1 cannot publish own batch (admin-only — 403)",
    instrPublishRes.status === 403,
    `status ${instrPublishRes.status}`,
  );

  const adminPublishRes = await call("PATCH", `/batches/${instrBatchId}`, {
    token: admin.token,
    body: { status: "UPCOMING" },
  });
  record(
    "admin can publish instructor's batch",
    adminPublishRes.status < 300,
    `status ${adminPublishRes.status}`,
  );

  console.log("\n\x1b[1mInstructor2 creates own batch (isolation check)\x1b[0m");
  const instr2BatchRes = await call("POST", "/batches", {
    token: instructor2.token,
    body: {
      title: `Course by Instructor2 ${uniq}`,
      slug: `course-instr2-${uniq}`,
      price: 0,
      currency: "INR",
      startDate,
      endDate,
      language: "English",
      deliveryMode: "RECORDED",
    },
  });
  const instr2BatchId = instr2BatchRes.data?.batchId ?? null;
  if (instr2BatchId) created.batchIds.push(instr2BatchId);
  record(
    "instructor2 can create own RECORDED batch",
    instr2BatchRes.status === 201 || instr2BatchRes.status === 200,
    `status ${instr2BatchRes.status}`,
  );
  if (instr2BatchId) {
    record(
      "instructor2's batch is DRAFT",
      instr2BatchRes.data?.status === "DRAFT",
      `status=${instr2BatchRes.data?.status}`,
    );

    const instr1OnInstr2Res = await call("POST", `/batches/${instr2BatchId}/subjects`, {
      token: instructor1.token,
      body: { name: "Unauthorized by Instr1", displayOrder: 1 },
    });
    record(
      "instructor1 cannot manage instructor2's batch (403)",
      instr1OnInstr2Res.status === 403,
      `status ${instr1OnInstr2Res.status}`,
    );
  }

  console.log("\n\x1b[1mAdmin creates RECORDED batch (baseline)\x1b[0m");
  const adminBatchRes = await call("POST", "/batches", {
    token: admin.token,
    body: {
      title: `Admin Course ${uniq}`,
      slug: `admin-course-${uniq}`,
      price: 0,
      currency: "INR",
      startDate,
      endDate,
      language: "English",
      deliveryMode: "RECORDED",
    },
  });
  const adminBatchId = adminBatchRes.data?.batchId ?? null;
  if (adminBatchId) created.batchIds.push(adminBatchId);
  record(
    "admin creates a RECORDED batch",
    adminBatchRes.status === 201 || adminBatchRes.status === 200,
    `status ${adminBatchRes.status}`,
  );

  if (adminBatchId) {
    const adminSubjRes = await call("POST", `/batches/${adminBatchId}/subjects`, {
      token: admin.token,
      body: { name: "Module 1", displayOrder: 1 },
    });
    const adminSubjId = adminSubjRes.data?.subjectId ?? null;
    record("admin adds subject to own batch", adminSubjRes.status < 300, `status ${adminSubjRes.status}`);

    if (adminSubjId) {
      const adminLessonRes = await call("POST", `/batches/${adminBatchId}/lessons`, {
        token: admin.token,
        body: { subjectId: adminSubjId, title: "Admin video lesson", type: "VIDEO", order: 1 },
      });
      const adminLessonId = adminLessonRes.data?.lessonId ?? null;
      record("admin adds video lesson", adminLessonRes.status < 300, `status ${adminLessonRes.status}`);

      if (adminLessonId) {
        const adminUploadAuthRes = await call("POST", "/video-encoding/create-upload", {
          token: admin.token,
          body: { batchId: adminBatchId, lessonId: adminLessonId, title: "Admin video" },
        });
        record(
          "admin gets TUS upload auth for own lesson",
          adminUploadAuthRes.status === 201 || adminUploadAuthRes.status === 200,
          `status ${adminUploadAuthRes.status} videoId=${adminUploadAuthRes.data?.videoId ?? "null"}`,
        );
      }
    }
  }

  return finish();
}

async function finish() {
  for (const f of created.tmpFiles) {
    try { fs.unlinkSync(f); } catch { /* ignore */ }
  }

  if (created.batchIds.length > 0) {
    try {
      const cleanupAdmin = await login("superadmin@grotutor.com");
      for (const batchId of created.batchIds) {
        try {
          const del = await call("DELETE", `/batches/${batchId}`, { token: cleanupAdmin.token });
          console.log(`\n\x1b[2mcleanup: deleted batch ${batchId} (status ${del.status})\x1b[0m`);
        } catch {
          console.log(`\n\x1b[33mcleanup: failed to delete batch ${batchId}\x1b[0m`);
        }
      }
    } catch {
      console.log("\n\x1b[33mcleanup: could not re-authenticate for batch cleanup\x1b[0m");
    }
  }

  const failed = results.filter((r) => !r.pass);
  console.log(`\n\x1b[1m${results.length - failed.length}/${results.length} checks passed\x1b[0m`);
  if (failed.length) {
    console.log("\n\x1b[31mFailures:\x1b[0m");
    for (const f of failed) console.log(`  - ${f.name}  ${f.detail}`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("\n\x1b[31mE2E aborted:\x1b[0m", err.message);
  finish().finally(() => process.exit(1));
});
