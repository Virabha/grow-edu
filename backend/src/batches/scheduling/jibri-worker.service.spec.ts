import { ServiceUnavailableException } from "@nestjs/common";

import { AppConfigService } from "../../config";
import { Clock } from "../../common/clock";
import { AuditLogService } from "../../audit/audit-log.service";
import { JobQueue } from "../../jobs/job-queue";
import { HetznerClient } from "./hetzner-client";
import { JibriWorkerService, hashToken } from "./jibri-worker.service";
import { JitsiMeetingProvider } from "./jitsi-meeting.provider";

const NOW = new Date("2026-08-24T09:00:00.000Z");

const clock: Clock = {
  now: () => NOW,
  epochMillis: () => NOW.getTime(),
};

function makeConfig(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    jibriEnabled: true,
    jibriMaxConcurrent: 3,
    jibriBootLeadMinutes: 5,
    jibriIdleTimeoutMinutes: 15,
    jibriLifetimeGraceMinutes: 60,
    backendUrl: "https://api.grotutor.com",
    ...overrides,
  } as unknown as AppConfigService;
}

function makeService(options: {
  config?: AppConfigService;
  overlapping?: number;
  hetzner?: Partial<HetznerClient>;
}) {
  const db = {
    select: () => ({
      from: () => ({
        innerJoin: () => ({
          where: async () => [{ total: options.overlapping ?? 0 }],
        }),
        where: async () => [{ total: options.overlapping ?? 0 }],
      }),
    }),
  };

  const hetzner: HetznerClient = {
    createServer: jest.fn(),
    deleteServer: jest.fn(),
    listServers: jest.fn(),
    ...options.hetzner,
  } as unknown as HetznerClient;

  const service = new JibriWorkerService(
    db as never,
    options.config ?? makeConfig(),
    { record: jest.fn() } as unknown as AuditLogService,
    { roomFor: (id: string) => `groedu-${id}` } as unknown as JitsiMeetingProvider,
    clock,
    { register: jest.fn(), enqueue: jest.fn(), repeat: jest.fn() } as unknown as JobQueue,
    hetzner,
  );

  return { service, hetzner };
}

describe("JibriWorkerService capacity guard", () => {
  const startsAt = new Date("2026-08-24T10:00:00.000Z");
  const endsAt = new Date("2026-08-24T11:00:00.000Z");

  it("allows a slot below the recorder limit", async () => {
    const { service } = makeService({ overlapping: 2 });
    await expect(
      service.assertCapacityFor(startsAt, endsAt),
    ).resolves.toBeUndefined();
  });

  it("refuses a slot once the recorder limit is reached", async () => {
    const { service } = makeService({ overlapping: 3 });
    await expect(service.assertCapacityFor(startsAt, endsAt)).rejects.toThrow(
      ServiceUnavailableException,
    );
  });

  it("does not police capacity while self-hosted recording is disabled", async () => {
    const { service } = makeService({
      overlapping: 99,
      config: makeConfig({ jibriEnabled: false }),
    });
    await expect(
      service.assertCapacityFor(startsAt, endsAt),
    ).resolves.toBeUndefined();
  });
});

describe("recorder bootstrap tokens", () => {
  it("hashes deterministically and differs per token", () => {
    expect(hashToken("abc")).toBe(hashToken("abc"));
    expect(hashToken("abc")).not.toBe(hashToken("abd"));
    expect(hashToken("abc")).toHaveLength(64);
  });
});

describe("recorder cloud-init", () => {
  it("carries only the single-use token, never a long-lived secret", () => {
    const { service } = makeService({});
    const userData = (
      service as unknown as {
        userDataFor(workerId: string, token: string): string;
      }
    ).userDataFor("worker-1", "one-time-token");

    expect(userData).toContain("#cloud-config");
    expect(userData).toContain("GROEDU_WORKER_ID=worker-1");
    expect(userData).toContain("GROEDU_BOOTSTRAP_TOKEN=one-time-token");
    expect(userData).toContain("GROEDU_API_URL=https://api.grotutor.com");
    expect(userData).not.toMatch(/AccessKey|BUNNY|APP_SECRET|HETZNER/i);
  });
});
