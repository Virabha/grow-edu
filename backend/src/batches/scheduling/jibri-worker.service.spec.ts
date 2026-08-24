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

type UpdateRecord = Record<string, unknown>;

function makeWorker(
  overrides: Partial<Record<string, unknown>> = {},
): Record<string, unknown> {
  return {
    workerId: "worker-1",
    batchSessionId: "session-1",
    batchId: "batch-1",
    organizationId: "org-1",
    status: "RECORDING",
    providerServerId: "srv-1",
    firstParticipantAt: null,
    destroyedAt: null,
    idleDeadlineAt: new Date("2026-08-24T08:00:00.000Z"),
    reapAt: new Date("2026-08-24T12:00:00.000Z"),
    attempts: 1,
    roomName: "room-1",
    bootstrapTokenHash: "hash",
    ...overrides,
  };
}

function makeSession(
  overrides: Partial<Record<string, unknown>> = {},
): Record<string, unknown> {
  return {
    sessionId: "session-1",
    batchId: "batch-1",
    organizationId: "org-1",
    recordingSkippedReason: null,
    scheduledStartAt: new Date("2026-08-24T10:00:00.000Z"),
    scheduledEndAt: new Date("2026-08-24T11:00:00.000Z"),
    ...overrides,
  };
}

type Chainable<T> = Promise<T> & { limit(_n: number): Promise<T> };

function chainable<T>(value: T): Chainable<T> {
  return Object.assign(Promise.resolve(value), {
    limit: (_n: number) => Promise.resolve(value),
  });
}

function makeTrackingDb(selectResponses: unknown[][], updates: UpdateRecord[]) {
  let selectIdx = 0;

  return {
    select: (_fields?: unknown) => {
      const idx = selectIdx++;
      const get = (): unknown[] =>
        (selectResponses[idx] as unknown[] | undefined) ?? [];
      return {
        from: (_t: unknown) => ({
          innerJoin: (_j: unknown, _on: unknown) => ({
            leftJoin: (_j2: unknown, _on2: unknown) => ({
              where: (_c: unknown) => chainable(get()),
            }),
            where: (_c: unknown) => chainable(get()),
          }),
          where: (_c: unknown) => chainable(get()),
        }),
      };
    },
    update: (_t: unknown) => ({
      set: (values: UpdateRecord) => ({
        where: (_c: unknown) => {
          updates.push(values);
          return Promise.resolve();
        },
      }),
    }),
    insert: (_t: unknown) => ({
      values: (_v: unknown) => ({
        onConflictDoNothing: () => ({
          returning: (_f: unknown) => {
            const i = selectIdx++;
            return Promise.resolve(
              (selectResponses[i] as unknown[] | undefined) ?? [],
            );
          },
        }),
      }),
    }),
  };
}

function makeFullService(
  selectResponses: unknown[][],
  updates: UpdateRecord[],
  hetznerOverrides: Partial<HetznerClient> = {},
  configOverrides: Partial<Record<string, unknown>> = {},
) {
  const db = makeTrackingDb(selectResponses, updates);
  const hetzner: HetznerClient = {
    createServer: jest
      .fn()
      .mockResolvedValue({ id: "srv-new", ipAddress: "1.2.3.4" }),
    deleteServer: jest.fn().mockResolvedValue(undefined),
    listServers: jest.fn().mockResolvedValue([]),
    ...hetznerOverrides,
  } as unknown as HetznerClient;

  const service = new JibriWorkerService(
    db as never,
    makeConfig(configOverrides),
    { record: jest.fn() } as unknown as AuditLogService,
    { roomFor: (id: string) => `groedu-${id}` } as unknown as JitsiMeetingProvider,
    clock,
    {
      register: jest.fn(),
      enqueue: jest.fn(),
      repeat: jest.fn(),
    } as unknown as JobQueue,
    hetzner,
  );

  return { service, hetzner };
}

describe("recorder teardown: destroy()", () => {
  it("preserves COMPLETED status rather than overwriting with DESTROYED", async () => {
    const updates: UpdateRecord[] = [];
    const { service } = makeFullService([], updates);
    const worker = makeWorker({ status: "COMPLETED", providerServerId: null });

    await service.destroy(worker as never, "RUN_COMPLETED");

    expect(updates[0]).toMatchObject({ status: "COMPLETED" });
  });

  it("preserves FAILED status rather than overwriting with DESTROYED", async () => {
    const updates: UpdateRecord[] = [];
    const { service } = makeFullService([], updates);
    const worker = makeWorker({ status: "FAILED", providerServerId: null });

    await service.destroy(worker as never, "RUN_FAILED");

    expect(updates[0]).toMatchObject({ status: "FAILED" });
  });

  it("writes DESTROYED for an active worker that is reaped", async () => {
    const updates: UpdateRecord[] = [];
    const { service } = makeFullService([], updates);
    const worker = makeWorker({ status: "RECORDING", providerServerId: null });

    await service.destroy(worker as never, "LIFETIME_EXCEEDED");

    expect(updates[0]).toMatchObject({ status: "DESTROYED" });
  });

  it("sets destroyedAt on the worker row when the server is successfully deleted", async () => {
    const updates: UpdateRecord[] = [];
    const { service } = makeFullService([], updates);
    const worker = makeWorker({ status: "RECORDING", providerServerId: "srv-1" });

    await service.destroy(worker as never, "LIFETIME_EXCEEDED");

    expect(updates[0]).toMatchObject({ destroyedAt: NOW });
  });

  it("does not update the row when the Hetzner delete call throws", async () => {
    const updates: UpdateRecord[] = [];
    const { service } = makeFullService([], updates, {
      deleteServer: jest.fn().mockRejectedValue(new Error("network timeout")),
    });
    const worker = makeWorker({ status: "RECORDING", providerServerId: "srv-1" });

    await service.destroy(worker as never, "LIFETIME_EXCEEDED");

    expect(updates).toHaveLength(0);
  });
});

describe("recorder teardown: reap() — terminal cleanup", () => {
  it("destroys a COMPLETED worker not yet cleaned up and preserves its status", async () => {
    const updates: UpdateRecord[] = [];
    const worker = makeWorker({ status: "COMPLETED", providerServerId: null });
    const { service } = makeFullService([[worker], [], [], []], updates);

    const { destroyed } = await service.reap();

    expect(destroyed).toBe(1);
    expect(updates[0]).toMatchObject({ status: "COMPLETED", destroyedAt: NOW });
  });

  it("destroys a FAILED worker not yet cleaned up and preserves its status", async () => {
    const updates: UpdateRecord[] = [];
    const worker = makeWorker({ status: "FAILED", providerServerId: null });
    const { service } = makeFullService([[worker], [], [], []], updates);

    const { destroyed } = await service.reap();

    expect(destroyed).toBe(1);
    expect(updates[0]).toMatchObject({ status: "FAILED", destroyedAt: NOW });
  });
});

describe("recorder teardown: reap() — lifetime expiry", () => {
  it("destroys an active recorder past its reap deadline and marks it DESTROYED", async () => {
    const updates: UpdateRecord[] = [];
    const worker = makeWorker({ status: "RECORDING", providerServerId: null });
    const { service } = makeFullService([[], [worker], [], []], updates);

    const { destroyed } = await service.reap();

    expect(destroyed).toBe(1);
    expect(updates[0]).toMatchObject({ status: "DESTROYED", destroyedAt: NOW });
  });
});

describe("recorder teardown: reap() — no-show", () => {
  it("destroys a recorder past idle deadline with no first participant and marks the session NO_SHOW", async () => {
    const updates: UpdateRecord[] = [];
    const worker = makeWorker({
      status: "READY",
      providerServerId: null,
      firstParticipantAt: null,
    });
    const session = makeSession();
    const { service } = makeFullService(
      [[], [], [worker], [session], []],
      updates,
      { listServers: jest.fn().mockResolvedValue([]) },
    );

    const { destroyed } = await service.reap();

    expect(destroyed).toBe(1);
    expect(updates[0]).toMatchObject({ status: "DESTROYED", destroyedAt: NOW });
    expect(updates[1]).toMatchObject({ recordingSkippedReason: "NO_SHOW" });
  });

  it("does not destroy a recorder that has a first participant even when past idle deadline", async () => {
    const updates: UpdateRecord[] = [];
    const { service, hetzner } = makeFullService(
      [[], [], [], []],
      updates,
      { listServers: jest.fn().mockResolvedValue([]) },
    );

    const { destroyed } = await service.reap();

    expect(destroyed).toBe(0);
    expect(hetzner.deleteServer).not.toHaveBeenCalled();
  });
});

describe("recorder teardown: empty sweep", () => {
  it("makes no Hetzner calls and counts zero destroyed when all reap query lists are empty", async () => {
    const updates: UpdateRecord[] = [];
    const { service, hetzner } = makeFullService(
      [[], [], [], []],
      updates,
      { listServers: jest.fn().mockResolvedValue([]) },
    );

    const { destroyed } = await service.reap();

    expect(destroyed).toBe(0);
    expect(hetzner.deleteServer).not.toHaveBeenCalled();
  });
});

describe("orphan sweep: destroyOrphans()", () => {
  it("deletes a Hetzner server with no matching active worker row", async () => {
    const updates: UpdateRecord[] = [];
    const { service, hetzner } = makeFullService(
      [[], [], [], []],
      updates,
      {
        listServers: jest.fn().mockResolvedValue([{ id: "srv-orphan" }]),
        deleteServer: jest.fn().mockResolvedValue(undefined),
      },
    );

    const { orphans } = await service.reap();

    expect(orphans).toBe(1);
    expect(hetzner.deleteServer).toHaveBeenCalledWith("srv-orphan");
  });

  it("does not delete a server belonging to a live in-window recorder", async () => {
    const updates: UpdateRecord[] = [];
    const { service, hetzner } = makeFullService(
      [[], [], [], [{ providerServerId: "srv-live" }]],
      updates,
      {
        listServers: jest.fn().mockResolvedValue([{ id: "srv-live" }]),
        deleteServer: jest.fn().mockResolvedValue(undefined),
      },
    );

    const { orphans } = await service.reap();

    expect(orphans).toBe(0);
    expect(hetzner.deleteServer).not.toHaveBeenCalled();
  });

  it("degrades to zero orphans rather than throwing when listing servers fails", async () => {
    const updates: UpdateRecord[] = [];
    const { service } = makeFullService(
      [[], [], []],
      updates,
      {
        listServers: jest
          .fn()
          .mockRejectedValue(new Error("hetzner unavailable")),
      },
    );

    const result = await service.reap();

    expect(result.orphans).toBe(0);
  });

  it("does not count a failed orphan delete toward the removed total", async () => {
    const updates: UpdateRecord[] = [];
    const { service } = makeFullService(
      [[], [], [], []],
      updates,
      {
        listServers: jest.fn().mockResolvedValue([{ id: "srv-bad" }]),
        deleteServer: jest.fn().mockRejectedValue(new Error("timeout")),
      },
    );

    const { orphans } = await service.reap();

    expect(orphans).toBe(0);
  });
});

describe("boot retry: retryFailedBoots()", () => {
  it("gives up on a stalled worker at MAX_PROVISION_ATTEMPTS and marks the class unrecorded", async () => {
    const updates: UpdateRecord[] = [];
    const worker = makeWorker({
      status: "PENDING",
      providerServerId: null,
      attempts: 2,
    });
    const session = makeSession();
    const { service } = makeFullService([[worker], [session]], updates);

    await (
      service as unknown as { retryFailedBoots(): Promise<void> }
    ).retryFailedBoots();

    expect(updates[0]).toMatchObject({ status: "FAILED" });
    expect(updates[1]).toMatchObject({
      recordingSkippedReason: "RECORDER_BOOT_FAILED",
    });
  });

  it("retries a stalled worker below MAX_PROVISION_ATTEMPTS and boots a new server", async () => {
    const updates: UpdateRecord[] = [];
    const worker = makeWorker({
      status: "PENDING",
      providerServerId: null,
      attempts: 1,
    });
    const session = makeSession();
    const { service, hetzner } = makeFullService(
      [[worker], [session]],
      updates,
      {
        createServer: jest
          .fn()
          .mockResolvedValue({ id: "srv-retry", ipAddress: "5.6.7.8" }),
      },
    );

    await (
      service as unknown as { retryFailedBoots(): Promise<void> }
    ).retryFailedBoots();

    expect(hetzner.createServer).toHaveBeenCalled();
    expect(updates.some((u) => u.status === "BOOTING")).toBe(true);
  });
});

describe("provisioning: empty due list", () => {
  it("writes no skip reason when nothing is due", async () => {
    const updates: UpdateRecord[] = [];
    const { service } = makeFullService([[], []], updates);

    await service.provisionDue();

    expect(
      updates.filter((u) => "recordingSkippedReason" in u),
    ).toHaveLength(0);
  });
});
