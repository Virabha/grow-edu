export const TEST_MAX_DEVICES = 2;

process.env.AUTH_MAX_DEVICES_PER_USER = String(TEST_MAX_DEVICES);

process.env.JITSI_DOMAIN = process.env.JITSI_DOMAIN ?? "https://8x8.vc";
process.env.JITSI_APP_ID = process.env.JITSI_APP_ID ?? "vpaas-magic-cookie-test";
process.env.JITSI_APP_SECRET =
  process.env.JITSI_APP_SECRET ?? "test-jitsi-signing-secret";
