import http from "node:http";
import { createHmac } from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const STORE = join(tmpdir(), "groedu-e2e-totp.json");
const PASSWORD = "Password123!";

export function apiCall(api, method, path, { token, body } = {}) {
  const payload = body === undefined ? null : JSON.stringify(body);
  const url = new URL(api + path);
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
          try {
            data = JSON.parse(text);
          } catch {
            data = text;
          }
        }
        resolve({ status: res.statusCode ?? 0, data });
      });
    });
    req.on("error", reject);
    if (payload) req.write(payload);
    req.end();
  });
}

export function totpCode(base32Secret) {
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

function loadStore() {
  if (!existsSync(STORE)) return {};
  try {
    return JSON.parse(readFileSync(STORE, "utf8"));
  } catch {
    return {};
  }
}

function saveStore(store) {
  writeFileSync(STORE, JSON.stringify(store, null, 2));
}

function tokenFrom(data) {
  return data?.accessToken ?? data?.access_token ?? data?.token ?? null;
}

export async function login(api, email, password = PASSWORD) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const r = await apiCall(api, "POST", "/auth/login", {
      body: { email, password },
    });

    if (r.status === 429) {
      await new Promise((res) => setTimeout(res, 15000 * (attempt + 1)));
      continue;
    }

    const direct = tokenFrom(r.data);
    if (direct) {
      return { token: direct, userId: r.data?.user?.userId ?? r.data?.user?.id ?? null };
    }

    const store = loadStore();

    if (r.data?.code === "SECOND_FACTOR_SETUP_REQUIRED") {
      const secret = r.data?.setup?.secret;
      const setupToken = r.data?.setupToken;
      if (!secret || !setupToken) {
        throw new Error(`2FA setup payload missing for ${email}`);
      }
      store[email] = secret;
      saveStore(store);
      const confirm = await apiCall(api, "POST", "/auth/login/second-factor/confirm", {
        body: { challengeToken: setupToken, code: totpCode(secret) },
      });
      const token = tokenFrom(confirm.data);
      if (!token) {
        throw new Error(
          `2FA confirm failed for ${email}: ${confirm.status} ${JSON.stringify(confirm.data).slice(0, 200)}`,
        );
      }
      return { token, userId: confirm.data?.user?.userId ?? null };
    }

    if (r.data?.code === "SECOND_FACTOR_REQUIRED") {
      const secret = store[email];
      if (!secret) {
        throw new Error(
          `${email} has 2FA enabled but no stored secret. Delete ${STORE} and re-run to re-enrol.`,
        );
      }
      const challengeToken = r.data?.challengeToken ?? r.data?.setupToken;
      const challenge = await apiCall(api, "POST", "/auth/login/second-factor", {
        body: { challengeToken, code: totpCode(secret) },
      });
      const token = tokenFrom(challenge.data);
      if (!token) {
        throw new Error(
          `2FA challenge failed for ${email}: ${challenge.status} ${JSON.stringify(challenge.data).slice(0, 200)}`,
        );
      }
      return { token, userId: challenge.data?.user?.userId ?? null };
    }

    throw new Error(
      `login failed for ${email}: ${r.status} ${JSON.stringify(r.data).slice(0, 200)}`,
    );
  }
  throw new Error(`login for ${email} still throttled after retries`);
}
