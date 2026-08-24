import { createHmac } from "crypto";

import { verifyJaasWebhookSignature } from "./jaas-webhook-signature";

describe("verifyJaasWebhookSignature", () => {
  const secret = "whsec_test";
  const timestamp = 1_632_490_060;
  const rawBody = Buffer.from('{\n  "eventType": "RECORDING_UPLOADED"\n}');

  function header(body = rawBody, at = timestamp): string {
    const signature = createHmac("sha256", secret)
      .update(`${at}.`)
      .update(body)
      .digest("base64");
    return `t=${at},v0=ignored,v1=${signature}`;
  }

  it("accepts the v1 HMAC over the timestamp and exact raw bytes", () => {
    expect(
      verifyJaasWebhookSignature({
        header: header(),
        rawBody,
        secret,
        nowEpochSeconds: timestamp + 30,
      }),
    ).toBe(true);
  });

  it("rejects a signature made over re-serialized JSON", () => {
    const compact = Buffer.from('{"eventType":"RECORDING_UPLOADED"}');
    expect(
      verifyJaasWebhookSignature({
        header: header(compact),
        rawBody,
        secret,
        nowEpochSeconds: timestamp,
      }),
    ).toBe(false);
  });

  it("rejects stale timestamps even when the HMAC matches", () => {
    expect(
      verifyJaasWebhookSignature({
        header: header(),
        rawBody,
        secret,
        nowEpochSeconds: timestamp + 301,
      }),
    ).toBe(false);
  });

  it("accepts any matching v1 during signing-key rotation", () => {
    expect(
      verifyJaasWebhookSignature({
        header: `${header()},v1=${Buffer.alloc(32).toString("base64")}`,
        rawBody,
        secret,
        nowEpochSeconds: timestamp,
      }),
    ).toBe(true);
  });
});
