import { AppConfigService } from "../../config";
import { Clock } from "../../common/clock";
import { JitsiMeetingProvider } from "./jitsi-meeting.provider";

function decodePart(token: string, index: number): Record<string, unknown> {
  const part = token.split(".")[index] ?? "";
  const padded = part + "=".repeat((4 - (part.length % 4)) % 4);
  return JSON.parse(
    Buffer.from(
      padded.replace(/-/g, "+").replace(/_/g, "/"),
      "base64",
    ).toString("utf8"),
  ) as Record<string, unknown>;
}

describe("JitsiMeetingProvider self-hosted compatibility", () => {
  const clock: Clock = {
    now: () => new Date("2026-08-24T09:00:00.000Z"),
    epochMillis: () => new Date("2026-08-24T09:00:00.000Z").getTime(),
  };
  const config = {
    jitsiDomain: "https://meet.example.test",
    jitsiAppId: "groedu-jitsi",
    jitsiAppSecret: "self-hosted-signing-secret",
    jitsiApiKeyId: undefined,
    jitsiPrivateKey: undefined,
  } as unknown as AppConfigService;

  it("uses an unprefixed room and the self-hosted external API", async () => {
    const provider = new JitsiMeetingProvider(config, clock);
    const provisioned = await provider.provision({
      provider: "JITSI",
      batchId: "batch-1",
      sessionId: "session-1",
      title: "Class",
      hostUserId: "teacher-1",
      startsAt: null,
      endsAt: null,
      autoRecord: true,
    });

    expect(provisioned.joinUrl).toBe(
      "https://meet.example.test/groedu-session-1",
    );
    expect(provisioned.autoRecordHonoured).toBe(false);
    expect(provider.clientConfigFor("groedu-session-1")).toEqual({
      domain: "meet.example.test",
      roomName: "groedu-session-1",
      externalApiUrl: "https://meet.example.test/external_api.js",
    });
  });

  it("uses the docker-jitsi-meet HS256 issuer, audience and domain claims", async () => {
    const provider = new JitsiMeetingProvider(config, clock);
    const token = await provider.tokenFor("groedu-session-1", {
      userId: "teacher-1",
      name: "Teacher",
      email: "teacher@example.test",
      moderator: true,
    });

    expect(token).not.toBeNull();
    if (!token) throw new Error("Expected a self-hosted moderator token");

    expect(decodePart(token, 0)).toMatchObject({ alg: "HS256", typ: "JWT" });
    expect(decodePart(token, 1)).toMatchObject({
      iss: "groedu-jitsi",
      aud: "groedu-jitsi",
      sub: "meet.example.test",
      room: "groedu-session-1",
    });
  });

  it("issues a self-hosted learner a non-moderator token so guests can stay disabled", async () => {
    const provider = new JitsiMeetingProvider(config, clock);
    const token = await provider.tokenFor("groedu-session-1", {
      userId: "learner-1",
      name: "Learner",
      email: "learner@example.test",
      moderator: false,
    });

    expect(token).not.toBeNull();
    if (!token) throw new Error("Expected a self-hosted learner token");

    const payload = decodePart(token, 1) as {
      context: { user: Record<string, unknown>; features: Record<string, unknown> };
    };
    expect(payload.context.user).toMatchObject({
      id: "learner-1",
      moderator: false,
    });
    expect(payload.context.features).toMatchObject({ recording: false });
  });

  it("marks the recorder identity hidden and lets it start recording", async () => {
    const provider = new JitsiMeetingProvider(config, clock);
    const token = await provider.tokenFor("groedu-session-1", {
      userId: "groedu-recorder-worker-1",
      name: "Groedu Recorder",
      email: "",
      moderator: true,
      hidden: true,
    });

    expect(token).not.toBeNull();
    if (!token) throw new Error("Expected a recorder token");

    const payload = decodePart(token, 1) as {
      context: { user: Record<string, unknown>; features: Record<string, unknown> };
    };
    expect(payload.context.user["hidden-from-recorder"]).toBe(true);
    expect(payload.context.features).toMatchObject({ recording: true });
  });

  it("refuses an 8x8 domain while the JaaS path is dormant", () => {
    const jaasConfig = {
      ...config,
      jitsiDomain: "https://8x8.vc",
      jaasEnabled: false,
    } as unknown as AppConfigService;
    const provider = new JitsiMeetingProvider(jaasConfig, clock);

    expect(() => provider.assertConfigured()).toThrow(/JAAS_ENABLED is false/);
  });
});
