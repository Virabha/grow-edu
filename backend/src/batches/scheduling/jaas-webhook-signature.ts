import { createHmac, timingSafeEqual } from "crypto";

export const JAAS_SIGNATURE_TOLERANCE_SECONDS = 5 * 60;

/**
 * Verify the v1 signature defined by 8x8 JaaS. The raw bytes are intentional:
 * re-serializing the parsed body changes the signed payload.
 */
export function verifyJaasWebhookSignature(input: {
  header: string | undefined;
  rawBody: Buffer;
  secret: string;
  nowEpochSeconds: number;
  toleranceSeconds?: number;
}): boolean {
  if (!input.header) return false;

  const timestamps: string[] = [];
  const signatures: string[] = [];
  for (const item of input.header.split(",")) {
    const separator = item.indexOf("=");
    if (separator < 1) continue;
    const scheme = item.slice(0, separator).trim();
    const value = item.slice(separator + 1).trim();
    if (scheme === "t") timestamps.push(value);
    if (scheme === "v1") signatures.push(value);
  }

  if (timestamps.length !== 1 || signatures.length === 0) return false;
  const timestampText = timestamps[0];
  if (!/^\d+$/.test(timestampText)) return false;
  const timestamp = Number(timestampText);
  if (!Number.isSafeInteger(timestamp)) return false;

  const tolerance = input.toleranceSeconds ?? JAAS_SIGNATURE_TOLERANCE_SECONDS;
  if (Math.abs(input.nowEpochSeconds - timestamp) > tolerance) return false;

  const expected = createHmac("sha256", input.secret)
    .update(timestampText, "utf8")
    .update(".")
    .update(input.rawBody)
    .digest();

  return signatures.some((candidate) => {
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(candidate)) return false;
    const supplied = Buffer.from(candidate, "base64");
    return (
      supplied.byteLength === expected.byteLength &&
      timingSafeEqual(supplied, expected)
    );
  });
}
