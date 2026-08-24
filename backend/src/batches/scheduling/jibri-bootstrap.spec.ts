import {
  BadRequestException,
  ConflictException,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";

import { AuditLogService } from "../../audit/audit-log.service";
import { Clock } from "../../common/clock";
import { AppConfigService } from "../../config";
import { BunnyClient } from "../../video-encoding/bunny-client";
import { JibriBootstrapController } from "./jibri-bootstrap.controller";
import { JibriBootstrapService } from "./jibri-bootstrap.service";
import { JitsiMeetingProvider } from "./jitsi-meeting.provider";
import { RecordingService } from "./recording.service";
import { hashToken } from "./jibri-worker.service";

const NOW = new Date("2026-08-24T10:00:00.000Z");
const FUTURE = new Date("2026-08-24T12:00:00.000Z");
const PAST = new Date("2026-08-24T08:00:00.000Z");
const RAW_TOKEN = "a-valid-bootstrap-token-32chars-x";
const TOKEN_HASH = hashToken(RAW_TOKEN);
const WORKER_ID = "worker-abc-123";
const SESSION_ID = "session-xyz";
const BATCH_ID = "batch-001";
const BUNNY_GUID = "vid-001";
const LIBRARY_ID = "lib-001";
const BUNNY_KEY = "bunny-access-key";
const ROOM = "groedu-room-1";

const clock: Clock = { now: () => NOW, epochMillis: () => NOW.getTime() };

function makeChainDb(results: unknown[][]) {
  let idx = 0;
  const next = () => Promise.resolve(results[idx++] ?? []) as Promise<unknown[]>;

  const chain = {
    from: () => chain,
    innerJoin: () => chain,
    leftJoin: () => chain,
    set: () => chain,
    where: () => chain,
    limit: () => next(),
    returning: () => next(),
    then: <T>(
      onFulfilled: (v: unknown[]) => T,
      onRejected?: (e: unknown) => T,
    ) => next().then(onFulfilled, onRejected),
  };

  return { select: () => chain, update: () => chain };
}

function makeWorker(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    workerId: WORKER_ID,
    batchSessionId: SESSION_ID,
    batchId: BATCH_ID,
    roomName: ROOM,
    bootstrapTokenHash: TOKEN_HASH,
    bootstrapUsedAt: null,
    reapAt: FUTURE,
    status: "BOOTING",
    bunnyVideoId: BUNNY_GUID,
    recordingStartedAt: null,
    ...overrides,
  };
}

function makeSession(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    sessionId: SESSION_ID,
    batchId: BATCH_ID,
    title: "Math 101",
    status: "LIVE",
    organizationId: "org-1",
    ...overrides,
  };
}

function makeConfig(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    jibriEnabled: true,
    jibriXmppUser: "jibri@xmpp",
    jibriXmppPassword: "xmpp-pass",
    jibriRecorderUser: "recorder@xmpp",
    jibriRecorderPassword: "rec-pass",
    jibriBreweryMuc: "brewery@xmpp",
    bunnyStreamLibraryId: LIBRARY_ID,
    bunnyStreamApiKey: BUNNY_KEY,
    backendUrl: "https://api.grotutor.com",
    ...overrides,
  } as unknown as AppConfigService;
}

function makeJitsi(tokenResult: string | null = "jwt-token") {
  return {
    tokenFor: jest.fn().mockResolvedValue(tokenResult),
    clientConfigFor: jest.fn().mockReturnValue({
      domain: "meet.example.com",
      roomName: ROOM,
      externalApiUrl: "https://meet.example.com/external_api.js",
    }),
  } as unknown as JitsiMeetingProvider;
}

function makeBunny(overrides: Partial<Record<string, jest.Mock>> = {}) {
  return {
    createVideo: jest.fn().mockResolvedValue({ guid: BUNNY_GUID }),
    deleteVideo: jest.fn().mockResolvedValue(undefined),
    uploadVideoFromUrl: jest.fn(),
    getVideoStatus: jest.fn(),
    ...overrides,
  } as unknown as BunnyClient;
}

function makeRecordings(overrides: Partial<Record<string, jest.Mock>> = {}) {
  return {
    attachRecording: jest
      .fn()
      .mockResolvedValue({ success: true, alreadyAttached: false }),
    ...overrides,
  } as unknown as RecordingService;
}

type ServiceBag = {
  service: JibriBootstrapService;
  bunny: jest.Mocked<BunnyClient>;
  jitsi: jest.Mocked<JitsiMeetingProvider>;
  recordings: jest.Mocked<RecordingService>;
  auditLog: jest.Mocked<AuditLogService>;
};

function makeService(options: {
  dbResults: unknown[][];
  config?: AppConfigService;
  jitsi?: JitsiMeetingProvider;
  bunny?: BunnyClient;
  recordings?: RecordingService;
}): ServiceBag {
  const db = makeChainDb(options.dbResults);
  const bunny = (options.bunny ?? makeBunny()) as jest.Mocked<BunnyClient>;
  const jitsi = (options.jitsi ??
    makeJitsi()) as jest.Mocked<JitsiMeetingProvider>;
  const recordings = (options.recordings ??
    makeRecordings()) as jest.Mocked<RecordingService>;
  const config = options.config ?? makeConfig();
  const auditLog = {
    record: jest.fn().mockResolvedValue(undefined),
  } as unknown as jest.Mocked<AuditLogService>;

  const service = new JibriBootstrapService(
    db as never,
    config,
    auditLog,
    jitsi,
    recordings,
    bunny,
    clock,
  );

  return { service, bunny, jitsi, recordings, auditLog };
}

function makeController(options: {
  config?: AppConfigService;
  bootstrap?: Partial<Record<string, jest.Mock>>;
} = {}) {
  const config = options.config ?? makeConfig();
  const bootstrap = {
    redeem: jest.fn().mockResolvedValue({}),
    markRecording: jest.fn().mockResolvedValue({ acknowledged: true }),
    reportUpload: jest
      .fn()
      .mockResolvedValue({ accepted: true, alreadyAttached: false }),
    ...options.bootstrap,
  } as unknown as JibriBootstrapService;

  return {
    controller: new JibriBootstrapController(config, bootstrap),
    bootstrap: bootstrap as jest.Mocked<JibriBootstrapService>,
  };
}

describe("JibriBootstrapService redeem — valid token on BOOTING recorder", () => {
  it("returns a grant with room, domain, moderator token, XMPP credentials, Bunny upload fields and callback URL", async () => {
    const { service } = makeService({
      dbResults: [
        [makeWorker()],
        [makeSession()],
        [{ workerId: WORKER_ID }],
      ],
    });

    const grant = await service.redeem(WORKER_ID, RAW_TOKEN);

    expect(grant.workerId).toBe(WORKER_ID);
    expect(grant.roomName).toBe(ROOM);
    expect(grant.domain).toBe("meet.example.com");
    expect(grant.moderatorToken).toBe("jwt-token");
    expect(grant.xmppServer).toBe("meet.example.com");
    expect(grant.jibriXmppUser).toBe("jibri@xmpp");
    expect(grant.jibriXmppPassword).toBe("xmpp-pass");
    expect(grant.jibriRecorderUser).toBe("recorder@xmpp");
    expect(grant.jibriRecorderPassword).toBe("rec-pass");
    expect(grant.jibriBreweryMuc).toBe("brewery@xmpp");
    expect(grant.bunnyLibraryId).toBe(LIBRARY_ID);
    expect(grant.bunnyVideoId).toBe(BUNNY_GUID);
    expect(grant.bunnyUploadUrl).toContain(LIBRARY_ID);
    expect(grant.bunnyUploadUrl).toContain(BUNNY_GUID);
    expect(grant.bunnyAccessKey).toBe(BUNNY_KEY);
    expect(grant.callbackUrl).toContain(WORKER_ID);
    expect(grant.callbackUrl).toContain("uploaded");
    expect(grant.maxDurationSeconds).toBeGreaterThanOrEqual(60);
  });
});

describe("JibriBootstrapService redeem — moderator token identity", () => {
  it("requests a token for the recorder identity that is hidden and carries moderator capability", async () => {
    const jitsi = makeJitsi("jwt-token") as jest.Mocked<JitsiMeetingProvider>;
    const { service } = makeService({
      dbResults: [
        [makeWorker()],
        [makeSession()],
        [{ workerId: WORKER_ID }],
      ],
      jitsi,
    });

    await service.redeem(WORKER_ID, RAW_TOKEN);

    expect(jitsi.tokenFor).toHaveBeenCalledWith(
      ROOM,
      expect.objectContaining({
        userId: `groedu-recorder-${WORKER_ID}`,
        moderator: true,
        hidden: true,
      }),
    );
  });
});

describe("JibriBootstrapService redeem — replay prevention", () => {
  it("refuses a token that was already redeemed", async () => {
    const { service } = makeService({
      dbResults: [[makeWorker({ bootstrapUsedAt: new Date("2026-08-24T09:30:00Z") })]],
    });

    await expect(service.redeem(WORKER_ID, RAW_TOKEN)).rejects.toThrow(
      ConflictException,
    );
  });

  it("refuses a token that does not match the stored hash", async () => {
    const { service } = makeService({
      dbResults: [[makeWorker()]],
    });

    await expect(
      service.redeem(WORKER_ID, "completely-wrong-token-value"),
    ).rejects.toThrow(UnauthorizedException);
  });

  it("already-used refusal is a different exception type from wrong-token refusal so the two events are distinguishable in logs", async () => {
    const already = makeService({
      dbResults: [[makeWorker({ bootstrapUsedAt: new Date("2026-08-24T09:30:00Z") })]],
    });
    const wrongToken = makeService({
      dbResults: [[makeWorker()]],
    });

    const alreadyErr = await already.service
      .redeem(WORKER_ID, RAW_TOKEN)
      .catch((e: unknown) => e);
    const wrongErr = await wrongToken.service
      .redeem(WORKER_ID, "completely-wrong-token-value")
      .catch((e: unknown) => e);

    expect(alreadyErr).toBeInstanceOf(ConflictException);
    expect(wrongErr).toBeInstanceOf(UnauthorizedException);
    expect(alreadyErr).not.toBe(wrongErr);
  });
});

describe("JibriBootstrapService redeem — constant-time comparison", () => {
  it("refuses a mismatched token without throwing a crypto error", async () => {
    const { service } = makeService({
      dbResults: [[makeWorker()]],
    });

    await expect(service.redeem(WORKER_ID, "x")).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it("refuses a token whose stored hash has an unexpected length without crashing", async () => {
    const { service } = makeService({
      dbResults: [[makeWorker({ bootstrapTokenHash: "short" })]],
    });

    await expect(service.redeem(WORKER_ID, RAW_TOKEN)).rejects.toThrow(
      UnauthorizedException,
    );
  });
});

describe("JibriBootstrapService redeem — expired lease", () => {
  it("refuses a recorder whose reapAt is already in the past", async () => {
    const { service } = makeService({
      dbResults: [[makeWorker({ reapAt: PAST })]],
    });

    await expect(service.redeem(WORKER_ID, RAW_TOKEN)).rejects.toThrow(
      ConflictException,
    );
  });
});

describe("JibriBootstrapService redeem — cancelled class", () => {
  it("refuses to bootstrap when the session is CANCELLED", async () => {
    const { service } = makeService({
      dbResults: [[makeWorker()], [makeSession({ status: "CANCELLED" })]],
    });

    await expect(service.redeem(WORKER_ID, RAW_TOKEN)).rejects.toThrow(
      ConflictException,
    );
  });
});

describe("JibriBootstrapService redeem — non-BOOTING recorder", () => {
  it("deletes the reserved Bunny video and refuses when the recorder is no longer in BOOTING status", async () => {
    const bunny = makeBunny() as jest.Mocked<BunnyClient>;
    const { service } = makeService({
      dbResults: [
        [makeWorker({ status: "READY" })],
        [makeSession()],
        [],
      ],
      bunny,
    });

    await expect(service.redeem(WORKER_ID, RAW_TOKEN)).rejects.toThrow(
      ConflictException,
    );
    expect(bunny.deleteVideo).toHaveBeenCalledWith(LIBRARY_ID, BUNNY_GUID);
  });
});

describe("JibriBootstrapService redeem — moderator token issuance failure", () => {
  it("deletes the reserved Bunny video before surfacing a ServiceUnavailableException", async () => {
    const bunny = makeBunny() as jest.Mocked<BunnyClient>;
    const jitsi = makeJitsi(null) as jest.Mocked<JitsiMeetingProvider>;
    const { service } = makeService({
      dbResults: [
        [makeWorker()],
        [makeSession()],
        [{ workerId: WORKER_ID }],
      ],
      bunny,
      jitsi,
    });

    await expect(service.redeem(WORKER_ID, RAW_TOKEN)).rejects.toThrow(
      ServiceUnavailableException,
    );
    expect(bunny.deleteVideo).toHaveBeenCalledWith(LIBRARY_ID, BUNNY_GUID);
  });
});

describe("JibriBootstrapService reportUpload — succeeded: true", () => {
  it("attaches the recording and moves the recorder to COMPLETED", async () => {
    const recordings = makeRecordings() as jest.Mocked<RecordingService>;
    const { service } = makeService({
      dbResults: [
        [makeWorker({ bootstrapUsedAt: NOW })],
        [],
      ],
      recordings,
    });

    const result = await service.reportUpload(
      {
        workerId: WORKER_ID,
        succeeded: true,
        durationSeconds: 3600,
      },
      RAW_TOKEN,
    );

    expect(result).toEqual({ accepted: true, alreadyAttached: false });
    expect(recordings.attachRecording).toHaveBeenCalledWith(
      BATCH_ID,
      SESSION_ID,
      expect.objectContaining({ videoId: BUNNY_GUID, durationSeconds: 3600 }),
    );
  });
});

describe("JibriBootstrapService reportUpload — succeeded: false", () => {
  it("deletes the reserved Bunny video, marks the recorder FAILED and records a skip reason on the session", async () => {
    const bunny = makeBunny() as jest.Mocked<BunnyClient>;
    const { service } = makeService({
      dbResults: [
        [makeWorker({ bootstrapUsedAt: NOW })],
        [],
        [],
      ],
      bunny,
    });

    const result = await service.reportUpload(
      {
        workerId: WORKER_ID,
        succeeded: false,
        durationSeconds: 0,
        error: "recorder crashed",
      },
      RAW_TOKEN,
    );

    expect(result).toEqual({ accepted: true, alreadyAttached: false });
    expect(bunny.deleteVideo).toHaveBeenCalledWith(LIBRARY_ID, BUNNY_GUID);
  });
});

describe("JibriBootstrapController — malformed upload body", () => {
  const LONG_ENOUGH_TOKEN = "a-valid-token-16ch";

  it.each([
    ["a non-object primitive", "string-body"],
    ["null", null],
    ["an array", [{ succeeded: true, durationSeconds: 60 }]],
    ["an object missing succeeded", { durationSeconds: 60 }],
    ["succeeded as a string", { succeeded: "yes", durationSeconds: 60 }],
    ["a float durationSeconds", { succeeded: true, durationSeconds: 1.5 }],
    ["a negative durationSeconds", { succeeded: true, durationSeconds: -1 }],
    [
      "durationSeconds above 86400",
      { succeeded: true, durationSeconds: 86401 },
    ],
    [
      "a non-string error field",
      { succeeded: false, durationSeconds: 0, error: 42 },
    ],
  ])("rejects %s", async (_label, body) => {
    const { controller } = makeController();

    await expect(
      controller.uploaded(WORKER_ID, LONG_ENOUGH_TOKEN, body),
    ).rejects.toThrow(BadRequestException);
  });
});

describe("JibriBootstrapController — JIBRI_ENABLED guard", () => {
  it("refuses all endpoints when JIBRI_ENABLED is false", async () => {
    const config = makeConfig({ jibriEnabled: false });
    const { controller } = makeController({ config });
    const token = "a-valid-16char-token";

    await expect(controller.redeem(WORKER_ID, token)).rejects.toThrow(
      ServiceUnavailableException,
    );
    await expect(controller.started(WORKER_ID, token)).rejects.toThrow(
      ServiceUnavailableException,
    );
    await expect(
      controller.uploaded(WORKER_ID, token, {
        succeeded: true,
        durationSeconds: 0,
      }),
    ).rejects.toThrow(ServiceUnavailableException);
  });
});
