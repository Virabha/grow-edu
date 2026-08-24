const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer");

const RUNTIME_ENV = process.env.GROEDU_RUNTIME_ENV || "/opt/groedu/runtime.env";
const JOIN_TIMEOUT_MS = 120_000;
const START_RETRY_MS = 15_000;
const MAX_START_ATTEMPTS = 8;

function loadEnv(file) {
  const raw = fs.readFileSync(file, "utf8");
  const values = {};
  for (const line of raw.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const index = trimmed.indexOf("=");
    if (index === -1) continue;
    values[trimmed.slice(0, index)] = trimmed.slice(index + 1);
  }
  return values;
}

function log(message) {
  process.stderr.write(`[groedu-recorder-bot] ${message}\n`);
}

async function notify(env, endpoint) {
  const url = `${env.GROEDU_API_URL}/webhooks/jibri/${env.GROEDU_WORKER_ID}/${endpoint}`;
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "X-Groedu-Recorder-Token": env.GROEDU_BOOTSTRAP_TOKEN,
        "Content-Type": "application/json",
      },
    });
    if (!response.ok) {
      log(`${endpoint} callback returned ${response.status}`);
    }
  } catch (error) {
    log(`${endpoint} callback failed: ${error.message}`);
  }
}

function pageHtml(env) {
  return `<!doctype html>
<html>
  <head><meta charset="utf-8" /></head>
  <body style="margin:0;background:#000">
    <div id="meet" style="width:100vw;height:100vh"></div>
    <script src="https://${env.JITSI_DOMAIN}/external_api.js"></script>
    <script>
      window.__groedu = { joined: false, recording: false, error: null };
      const api = new JitsiMeetExternalAPI(${JSON.stringify(env.JITSI_DOMAIN)}, {
        roomName: ${JSON.stringify(env.ROOM_NAME)},
        jwt: ${JSON.stringify(env.MODERATOR_TOKEN)},
        parentNode: document.getElementById("meet"),
        userInfo: { displayName: "Groedu Recorder" },
        configOverwrite: {
          startWithAudioMuted: true,
          startWithVideoMuted: true,
          prejoinPageEnabled: false,
          disableDeepLinking: true,
        },
      });
      window.__groeduApi = api;
      api.addEventListener("videoConferenceJoined", () => {
        window.__groedu.joined = true;
      });
      api.addEventListener("recordingStatusChanged", (event) => {
        window.__groedu.recording = Boolean(event && event.on);
        if (event && event.error) window.__groedu.error = String(event.error);
      });
      api.addEventListener("errorOccurred", (event) => {
        window.__groedu.error = JSON.stringify(event);
      });
    </script>
  </body>
</html>`;
}

async function main() {
  const env = loadEnv(RUNTIME_ENV);
  for (const key of [
    "JITSI_DOMAIN",
    "ROOM_NAME",
    "MODERATOR_TOKEN",
    "GROEDU_API_URL",
    "GROEDU_WORKER_ID",
    "GROEDU_BOOTSTRAP_TOKEN",
  ]) {
    if (!env[key]) throw new Error(`${key} missing from ${RUNTIME_ENV}`);
  }

  const pageFile = path.join("/opt/groedu", "recorder-page.html");
  fs.writeFileSync(pageFile, pageHtml(env), { mode: 0o600 });

  const browser = await puppeteer.launch({
    headless: "new",
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--use-fake-ui-for-media-stream",
      "--use-fake-device-for-media-stream",
      "--autoplay-policy=no-user-gesture-required",
    ],
  });

  const page = await browser.newPage();
  await page.goto(`file://${pageFile}`, { waitUntil: "domcontentloaded" });

  log("waiting to join the conference");
  await page.waitForFunction("window.__groedu && window.__groedu.joined", {
    timeout: JOIN_TIMEOUT_MS,
  });
  log("joined; requesting recording");

  let started = false;
  for (let attempt = 1; attempt <= MAX_START_ATTEMPTS; attempt += 1) {
    await page.evaluate(() => {
      window.__groeduApi.executeCommand("startRecording", { mode: "file" });
    });

    try {
      await page.waitForFunction("window.__groedu.recording === true", {
        timeout: START_RETRY_MS,
      });
      started = true;
      break;
    } catch {
      const detail = await page.evaluate(() => window.__groedu.error);
      log(`start attempt ${attempt} did not take effect${detail ? `: ${detail}` : ""}`);
    }
  }

  if (!started) {
    log("recording never started; leaving so the reaper can clean up");
    await browser.close();
    process.exitCode = 1;
    return;
  }

  log("recording started");
  await notify(env, "recording-started");

  const maxDuration = Number(env.MAX_DURATION_SECONDS || 0);
  const deadline =
    Date.now() + (Number.isFinite(maxDuration) && maxDuration > 0
      ? maxDuration * 1000
      : 4 * 60 * 60 * 1000);

  while (Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 15_000));
    const state = await page
      .evaluate(() => ({
        recording: window.__groedu.recording,
        joined: window.__groedu.joined,
      }))
      .catch(() => null);

    if (!state) {
      log("recorder page died");
      break;
    }
    if (!state.recording) {
      log("recording stopped");
      break;
    }
  }

  log("stopping recording");
  await page
    .evaluate(() => {
      window.__groeduApi.executeCommand("stopRecording", "file");
      window.__groeduApi.executeCommand("hangup");
    })
    .catch(() => undefined);

  await new Promise((resolve) => setTimeout(resolve, 10_000));
  await browser.close();
}

main().catch((error) => {
  log(`fatal: ${error.message}`);
  process.exit(1);
});
