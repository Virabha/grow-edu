import express = require("express");
import request = require("supertest");

import {
  createCorsMiddleware,
  isOriginAllowed,
  parseOriginList,
  type CorsPolicy,
} from "./cors";

const ALLOWED = "https://admin.grotutor.com";
const ALSO_ALLOWED = "https://grotutor.com";
const DISALLOWED = "https://evil.example.com";

function appFor(policy: CorsPolicy) {
  const app = express();
  app.use(createCorsMiddleware(policy));
  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });
  app.post("/settings/commission", (_req, res) => {
    res.json({ ok: true });
  });
  return app;
}

const strictPolicy: CorsPolicy = {
  allowedOrigins: [ALLOWED, ALSO_ALLOWED],
  allowAnyOrigin: false,
};

describe("parseOriginList", () => {
  it("normalises, de-duplicates and drops wildcards", () => {
    expect(
      parseOriginList(
        " https://Admin.Grotutor.com/ , https://admin.grotutor.com , *, https://*.grotutor.com, , not-a-url ",
      ),
    ).toEqual(["https://admin.grotutor.com"]);
  });

  it("returns an empty list for an absent value", () => {
    expect(parseOriginList(undefined)).toEqual([]);
    expect(parseOriginList("")).toEqual([]);
  });

  it("rejects non-http schemes", () => {
    expect(parseOriginList("file:///etc,javascript:alert(1)")).toEqual([]);
  });
});

describe("isOriginAllowed", () => {
  it("allows a configured origin regardless of case or trailing slash", () => {
    expect(isOriginAllowed(strictPolicy, "https://ADMIN.grotutor.com")).toBe(
      true,
    );
  });

  it("refuses an unconfigured origin", () => {
    expect(isOriginAllowed(strictPolicy, DISALLOWED)).toBe(false);
  });

  it("refuses a missing origin", () => {
    expect(isOriginAllowed(strictPolicy, undefined)).toBe(false);
  });

  it("only reflects anything when explicitly permissive", () => {
    expect(
      isOriginAllowed(
        { allowedOrigins: [], allowAnyOrigin: true },
        DISALLOWED,
      ),
    ).toBe(true);
  });
});

describe("cors middleware", () => {
  it("reflects an allowed origin with credentials and Vary", async () => {
    const res = await request(appFor(strictPolicy))
      .get("/health")
      .set("Origin", ALLOWED);

    expect(res.status).toBe(200);
    expect(res.headers["access-control-allow-origin"]).toBe(ALLOWED);
    expect(res.headers["access-control-allow-credentials"]).toBe("true");
    expect(res.headers["vary"]).toContain("Origin");
  });

  it("sends no allow-origin header for a disallowed origin", async () => {
    const res = await request(appFor(strictPolicy))
      .get("/health")
      .set("Origin", DISALLOWED);

    expect(res.status).toBe(200);
    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
    expect(res.headers["access-control-allow-credentials"]).toBeUndefined();
    expect(res.headers["vary"]).toContain("Origin");
  });

  it("never emits a wildcard allow-origin, even when permissive", async () => {
    const permissive = appFor({ allowedOrigins: [], allowAnyOrigin: true });

    const withOrigin = await request(permissive)
      .get("/health")
      .set("Origin", DISALLOWED);
    expect(withOrigin.headers["access-control-allow-origin"]).toBe(DISALLOWED);

    const withoutOrigin = await request(permissive).get("/health");
    expect(withoutOrigin.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("answers a preflight from an allowed origin with the method and header list", async () => {
    const res = await request(appFor(strictPolicy))
      .options("/settings/commission")
      .set("Origin", ALLOWED)
      .set("Access-Control-Request-Method", "PUT")
      .set("Access-Control-Request-Headers", "authorization,content-type");

    expect(res.status).toBe(204);
    expect(res.headers["access-control-allow-origin"]).toBe(ALLOWED);
    expect(res.headers["access-control-allow-methods"]).toContain("PUT");
    expect(res.headers["access-control-allow-headers"]).toBe(
      "authorization,content-type",
    );
    expect(res.headers["access-control-max-age"]).toBe("86400");
  });

  it("answers a preflight from a disallowed origin without any allow headers", async () => {
    const res = await request(appFor(strictPolicy))
      .options("/settings/commission")
      .set("Origin", DISALLOWED)
      .set("Access-Control-Request-Method", "PUT");

    expect(res.status).toBe(204);
    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
    expect(res.headers["access-control-allow-methods"]).toBeUndefined();
  });

  it("leaves originless server-to-server calls untouched", async () => {
    const res = await request(appFor(strictPolicy)).get("/health");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
  });
});
