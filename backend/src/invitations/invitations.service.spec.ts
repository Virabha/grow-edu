import { BadRequestException, NotFoundException } from "@nestjs/common";
import { Test } from "@nestjs/testing";

jest.mock("bcrypt", () => ({
  hash: jest.fn().mockResolvedValue("bcrypt-hash"),
  compare: jest.fn(),
}));

import { BatchAccessService } from "../batches/access/batch-access.service";
import { BatchEnrolmentService } from "../batches/enrolment/batch-enrolment.service";
import { CLOCK } from "../common/clock";
import { AppConfigService } from "../config";
import { DATABASE_CONNECTION } from "../database/database.module";
import { batches, invitations, users } from "../database/schema";
import { EmailService } from "../email/email.service";
import { JOB_QUEUE } from "../jobs/job-queue";
import { hashInvitationToken } from "./invitation-token";
import { InvitationsService, SEND_INVITATION_JOB } from "./invitations.service";

const NOW = new Date("2026-03-01T10:00:00.000Z");
const DAY = 24 * 60 * 60 * 1000;
const BATCH_ID = "batch-1";
const ADMIN_ID = "admin-1";
const RAW_TOKEN = "a-raw-invitation-token-value-0123456789";

type Row = Record<string, unknown>;

type Mutation = { table: unknown; values: Row };

class FakeDb {
  private readonly selects = new Map<unknown, Row[][]>();
  private readonly inserted = new Map<unknown, Row[][]>();
  private readonly updated = new Map<unknown, Row[][]>();
  private readonly insertFailures = new Map<unknown, unknown[]>();

  readonly inserts: Mutation[] = [];
  readonly updates: Mutation[] = [];

  queueSelect(table: unknown, rows: Row[]): this {
    push(this.selects, table, rows);
    return this;
  }

  queueInsertReturning(table: unknown, rows: Row[]): this {
    push(this.inserted, table, rows);
    return this;
  }

  queueUpdateReturning(table: unknown, rows: Row[]): this {
    push(this.updated, table, rows);
    return this;
  }

  failNextInsert(table: unknown, error: unknown): this {
    const queue = this.insertFailures.get(table) ?? [];
    queue.push(error);
    this.insertFailures.set(table, queue);
    return this;
  }

  insertedInto(table: unknown): Row[] {
    return this.inserts.filter((m) => m.table === table).map((m) => m.values);
  }

  updatesTo(table: unknown): Row[] {
    return this.updates.filter((m) => m.table === table).map((m) => m.values);
  }

  select(_fields?: unknown) {
    let table: unknown = null;
    const node = chain(() => shift(this.selects, table) ?? []);
    node.from = (source: unknown) => {
      table = source;
      return node;
    };
    return node;
  }

  insert(table: unknown) {
    return {
      values: (values: Row) => {
        const failure = this.insertFailures.get(table)?.shift();
        const run = () => {
          if (failure) throw failure;
          this.inserts.push({ table, values });
          return shift(this.inserted, table) ?? [defaultInserted(table, values)];
        };
        return chain(run);
      },
    };
  }

  update(table: unknown) {
    return {
      set: (values: Row) => {
        let wantsReturning = false;
        const run = () => {
          this.updates.push({ table, values });
          if (!wantsReturning) return [];
          return shift(this.updated, table) ?? [];
        };
        const node = chain(run);
        node.returning = () => {
          wantsReturning = true;
          return node;
        };
        return node;
      },
    };
  }

  transaction<T>(callback: (tx: FakeDb) => Promise<T>): Promise<T> {
    return callback(this);
  }
}

type ChainNode = {
  [key: string]: unknown;
  from?: (source: unknown) => ChainNode;
  then: (
    onOk: (value: Row[]) => unknown,
    onErr?: (reason: unknown) => unknown,
  ) => Promise<unknown>;
};

const PASSTHROUGH = [
  "where",
  "limit",
  "offset",
  "orderBy",
  "groupBy",
  "having",
  "leftJoin",
  "innerJoin",
  "rightJoin",
  "returning",
  "onConflictDoNothing",
  "onConflictDoUpdate",
];

function chain(run: () => Row[]): ChainNode {
  const node = {} as ChainNode;
  for (const name of PASSTHROUGH) {
    node[name] = () => node;
  }
  node.then = (onOk, onErr) =>
    Promise.resolve()
      .then(run)
      .then(onOk, onErr);
  return node;
}

function push(store: Map<unknown, Row[][]>, table: unknown, rows: Row[]): void {
  const queue = store.get(table) ?? [];
  queue.push(rows);
  store.set(table, queue);
}

function shift(
  store: Map<unknown, Row[][]>,
  table: unknown,
): Row[] | undefined {
  return store.get(table)?.shift();
}

function defaultInserted(table: unknown, values: Row): Row {
  if (table === users) return { userId: "user-new", ...values };
  if (table === invitations) return { invitationId: "inv-new", ...values };
  return { ...values };
}

function pendingInvitation(overrides: Row = {}): Row {
  return {
    organizationId: null,
    invitationId: "inv-1",
    email: "invitee@example.test",
    batchId: BATCH_ID,
    invitedBy: ADMIN_ID,
    role: "LEARNER",
    status: "PENDING",
    tokenHash: hashInvitationToken(RAW_TOKEN),
    expiresAt: new Date(NOW.getTime() + 14 * DAY),
    lastSentAt: null,
    acceptedAt: null,
    revokedAt: null,
    acceptedUserId: null,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

function batchRow(): Row {
  return { batchId: BATCH_ID, title: "React Basics", slug: "react-basics" };
}

type Harness = {
  service: InvitationsService;
  db: FakeDb;
  jobs: { register: jest.Mock; enqueue: jest.Mock; repeat: jest.Mock };
  access: { requireBatch: jest.Mock; isEnrolled: jest.Mock };
  enrolments: { grant: jest.Mock; announceEnrolment: jest.Mock };
  email: { sendNotificationEmail: jest.Mock };
};

async function build(db: FakeDb): Promise<Harness> {
  const jobs = {
    register: jest.fn(),
    enqueue: jest.fn().mockResolvedValue(undefined),
    repeat: jest.fn().mockResolvedValue(undefined),
  };
  const access = {
    requireBatch: jest.fn().mockResolvedValue(batchRow()),
    isEnrolled: jest.fn().mockResolvedValue(false),
  };
  const enrolments = {
    grant: jest.fn().mockResolvedValue(undefined),
    announceEnrolment: jest.fn().mockResolvedValue(undefined),
  };
  const email = {
    sendNotificationEmail: jest.fn().mockResolvedValue(undefined),
  };

  const moduleRef = await Test.createTestingModule({
    providers: [
      InvitationsService,
      { provide: DATABASE_CONNECTION, useValue: db },
      {
        provide: CLOCK,
        useValue: { now: () => NOW, epochMillis: () => NOW.getTime() },
      },
      { provide: JOB_QUEUE, useValue: jobs },
      {
        provide: AppConfigService,
        useValue: { frontendUrl: "https://grotutor.com/" },
      },
      { provide: EmailService, useValue: email },
      { provide: BatchAccessService, useValue: access },
      { provide: BatchEnrolmentService, useValue: enrolments },
    ],
  }).compile();

  return {
    service: moduleRef.get(InvitationsService),
    db,
    jobs,
    access,
    enrolments,
    email,
  };
}

async function rejection(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("expected the call to reject");
}

describe("InvitationsService — accept", () => {
  it("creates the account, enrols and burns the invitation for a new invitee", async () => {
    const db = new FakeDb()
      .queueSelect(invitations, [pendingInvitation()])
      .queueSelect(batches, [batchRow()])
      .queueSelect(users, [])
      .queueSelect(batches, [batchRow()]);
    const harness = await build(db);

    const result = await harness.service.accept({
      token: RAW_TOKEN,
      password: "a-good-password",
      firstName: "Ada",
      lastName: "Lovelace",
    });

    expect(result.status).toBe("accepted");
    expect(result.accountCreated).toBe(true);
    expect(result.batchSlug).toBe("react-basics");

    const account = db.insertedInto(users)[0];
    expect(account.email).toBe("invitee@example.test");
    expect(account.password).toBe("bcrypt-hash");
    expect(account.firstName).toBe("Ada");

    expect(harness.enrolments.grant).toHaveBeenCalledWith(
      BATCH_ID,
      "user-new",
      expect.objectContaining({ source: "ADMIN_GRANT", grantedBy: ADMIN_ID }),
    );

    const burn = db.updatesTo(invitations).at(-1);
    expect(burn).toMatchObject({ status: "ACCEPTED", acceptedUserId: "user-new" });
  });

  it("joins an invitee who already has an account without touching their password", async () => {
    const db = new FakeDb()
      .queueSelect(invitations, [pendingInvitation()])
      .queueSelect(batches, [batchRow()])
      .queueSelect(users, [{ userId: "user-existing" }])
      .queueSelect(batches, [batchRow()]);
    const harness = await build(db);

    const result = await harness.service.accept({
      token: RAW_TOKEN,
      password: "ignored-password",
    });

    expect(result.accountCreated).toBe(false);
    expect(result.userId).toBe("user-existing");
    expect(db.insertedInto(users)).toHaveLength(0);
    expect(db.updatesTo(users)).toHaveLength(0);
    expect(harness.enrolments.grant).toHaveBeenCalledWith(
      BATCH_ID,
      "user-existing",
      expect.any(Object),
    );
  });

  it("refuses a second accept with the same token", async () => {
    const db = new FakeDb().queueSelect(invitations, [
      pendingInvitation({
        status: "ACCEPTED",
        acceptedAt: NOW,
        acceptedUserId: "user-existing",
      }),
    ]);
    const harness = await build(db);

    const error = await rejection(harness.service.accept({ token: RAW_TOKEN }));

    expect(error).toBeInstanceOf(NotFoundException);
    expect((error as NotFoundException).getResponse()).toMatchObject({
      code: "INVITATION_LINK_NOT_USABLE",
    });
    expect(db.insertedInto(users)).toHaveLength(0);
  });

  it("refuses an expired invitation", async () => {
    const db = new FakeDb().queueSelect(invitations, [
      pendingInvitation({ expiresAt: new Date(NOW.getTime() - 1000) }),
    ]);
    const harness = await build(db);

    const error = await rejection(harness.service.accept({ token: RAW_TOKEN }));

    expect(error).toBeInstanceOf(NotFoundException);
    expect(harness.enrolments.grant).not.toHaveBeenCalled();
  });

  it("refuses a revoked invitation", async () => {
    const db = new FakeDb().queueSelect(invitations, [
      pendingInvitation({ status: "REVOKED", revokedAt: NOW }),
    ]);
    const harness = await build(db);

    const error = await rejection(harness.service.accept({ token: RAW_TOKEN }));

    expect(error).toBeInstanceOf(NotFoundException);
    expect(harness.enrolments.grant).not.toHaveBeenCalled();
  });

  it("gives the same generic error for an unknown token", async () => {
    const db = new FakeDb().queueSelect(invitations, []);
    const harness = await build(db);

    const error = await rejection(
      harness.service.accept({ token: "some-other-token-value-abcdefgh" }),
    );

    expect(error).toBeInstanceOf(NotFoundException);
    expect((error as NotFoundException).getResponse()).toMatchObject({
      code: "INVITATION_LINK_NOT_USABLE",
      message: "This invitation link is no longer valid.",
    });
  });

  it("requires a password when the invitee has no account", async () => {
    const db = new FakeDb()
      .queueSelect(invitations, [pendingInvitation()])
      .queueSelect(batches, [batchRow()])
      .queueSelect(users, []);
    const harness = await build(db);

    const error = await rejection(harness.service.accept({ token: RAW_TOKEN }));

    expect(error).toBeInstanceOf(BadRequestException);
    expect(db.insertedInto(users)).toHaveLength(0);
  });
});

describe("InvitationsService — inspect", () => {
  it("describes the batch without echoing the token", async () => {
    const db = new FakeDb()
      .queueSelect(invitations, [pendingInvitation()])
      .queueSelect(batches, [{ title: "React Basics", slug: "react-basics" }])
      .queueSelect(users, []);
    const harness = await build(db);

    const brief = await harness.service.inspect(RAW_TOKEN);

    expect(brief).toMatchObject({
      email: "invitee@example.test",
      batchTitle: "React Basics",
      batchSlug: "react-basics",
      requiresPassword: true,
    });
    expect(JSON.stringify(brief)).not.toContain(RAW_TOKEN);
    expect(JSON.stringify(brief)).not.toContain(hashInvitationToken(RAW_TOKEN));
  });

  it("reports requiresPassword false when the address already has an account", async () => {
    const db = new FakeDb()
      .queueSelect(invitations, [pendingInvitation()])
      .queueSelect(batches, [{ title: "React Basics", slug: "react-basics" }])
      .queueSelect(users, [
        { userId: "user-existing", email: "invitee@example.test" },
      ]);
    const harness = await build(db);

    const brief = await harness.service.inspect(RAW_TOKEN);

    expect(brief.requiresPassword).toBe(false);
  });

  it("refuses an expired invitation", async () => {
    const db = new FakeDb().queueSelect(invitations, [
      pendingInvitation({ expiresAt: new Date(NOW.getTime() - 1) }),
    ]);
    const harness = await build(db);

    const error = await rejection(harness.service.inspect(RAW_TOKEN));

    expect(error).toBeInstanceOf(NotFoundException);
  });
});

describe("InvitationsService — resend", () => {
  it("revives a revoked invitation with a fresh token and expiry", async () => {
    const revoked = pendingInvitation({ status: "REVOKED", revokedAt: NOW });
    const db = new FakeDb()
      .queueSelect(invitations, [revoked])
      .queueSelect(invitations, [])
      .queueUpdateReturning(invitations, [
        pendingInvitation({ lastSentAt: NOW }),
      ]);
    const harness = await build(db);

    const result = await harness.service.resend("inv-1");

    expect(result.revived).toBe(true);
    expect(result.resent).toBe(true);

    const revive = db.updatesTo(invitations).at(-1) as Row;
    expect(revive.status).toBe("PENDING");
    expect(revive.revokedAt).toBeNull();
    expect(revive.expiresAt).toEqual(new Date(NOW.getTime() + 14 * DAY));
    expect(revive.tokenHash).not.toBe(hashInvitationToken(RAW_TOKEN));

    expect(harness.jobs.enqueue).toHaveBeenCalledWith(
      SEND_INVITATION_JOB,
      expect.objectContaining({ invitationId: "inv-1" }),
    );
    expect(JSON.stringify(result)).not.toContain(revive.tokenHash as string);
  });

  it("revives an expired invitation", async () => {
    const db = new FakeDb()
      .queueSelect(invitations, [pendingInvitation({ status: "EXPIRED" })])
      .queueSelect(invitations, [])
      .queueUpdateReturning(invitations, [pendingInvitation()]);
    const harness = await build(db);

    const result = await harness.service.resend("inv-1");

    expect(result.revived).toBe(true);
    expect(db.updatesTo(invitations).at(-1)).toMatchObject({
      status: "PENDING",
    });
  });

  it("refuses to revive when a live invitation already exists for the address", async () => {
    const db = new FakeDb()
      .queueSelect(invitations, [pendingInvitation({ status: "REVOKED" })])
      .queueSelect(invitations, [pendingInvitation({ invitationId: "inv-2" })]);
    const harness = await build(db);

    const error = await rejection(harness.service.resend("inv-1"));

    expect(error).toBeInstanceOf(BadRequestException);
    expect(harness.jobs.enqueue).not.toHaveBeenCalled();
  });

  it("refuses to revive when the address is already enrolled in the batch", async () => {
    const revoked = pendingInvitation({ status: "REVOKED", revokedAt: NOW });
    const db = new FakeDb()
      .queueSelect(invitations, [revoked])
      .queueSelect(invitations, [])
      .queueSelect(users, [{ userId: "user-9", email: revoked.email }]);
    const harness = await build(db);
    harness.access.isEnrolled.mockResolvedValue(true);

    const error = await rejection(harness.service.resend("inv-1"));

    expect(error).toBeInstanceOf(BadRequestException);
    expect(
      db.updatesTo(invitations).filter((row) => row.status === "PENDING"),
    ).toHaveLength(0);
    expect(harness.jobs.enqueue).not.toHaveBeenCalled();
  });

  it("revives when the address has an account but is not in the batch", async () => {
    const revoked = pendingInvitation({ status: "REVOKED", revokedAt: NOW });
    const db = new FakeDb()
      .queueSelect(invitations, [revoked])
      .queueSelect(invitations, [])
      .queueSelect(users, [{ userId: "user-9", email: revoked.email }])
      .queueUpdateReturning(invitations, [pendingInvitation()]);
    const harness = await build(db);
    harness.access.isEnrolled.mockResolvedValue(false);

    const result = await harness.service.resend("inv-1");

    expect(result.revived).toBe(true);
    expect(db.updatesTo(invitations).at(-1)).toMatchObject({
      status: "PENDING",
    });
  });

  it("refuses to resend an accepted invitation", async () => {
    const db = new FakeDb().queueSelect(invitations, [
      pendingInvitation({ status: "ACCEPTED", acceptedAt: NOW }),
    ]);
    const harness = await build(db);

    const error = await rejection(harness.service.resend("inv-1"));

    expect(error).toBeInstanceOf(BadRequestException);
    expect(harness.jobs.enqueue).not.toHaveBeenCalled();
  });

  it("rotates the token of a pending invitation without marking it revived", async () => {
    const db = new FakeDb()
      .queueSelect(invitations, [pendingInvitation()])
      .queueUpdateReturning(invitations, [pendingInvitation()]);
    const harness = await build(db);

    const result = await harness.service.resend("inv-1");

    expect(result.revived).toBe(false);
    expect(db.updatesTo(invitations).at(-1)?.tokenHash).not.toBe(
      hashInvitationToken(RAW_TOKEN),
    );
  });

  it("404s on an unknown invitation id", async () => {
    const db = new FakeDb().queueSelect(invitations, []);
    const harness = await build(db);

    await expect(harness.service.resend("nope")).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});

describe("InvitationsService — getLink", () => {
  it("returns an acceptUrl for a pending invitation without enqueuing an email", async () => {
    const db = new FakeDb()
      .queueSelect(invitations, [pendingInvitation()])
      .queueUpdateReturning(invitations, [pendingInvitation()]);
    const harness = await build(db);

    const result = await harness.service.getLink("inv-1");

    expect(result.acceptUrl).toMatch(/^https:\/\/grotutor\.com\/invitations\/accept\?token=/);
    expect(harness.jobs.enqueue).not.toHaveBeenCalled();
  });

  it("rotates the token so the acceptUrl contains a fresh token, never the hash", async () => {
    const db = new FakeDb()
      .queueSelect(invitations, [pendingInvitation()])
      .queueUpdateReturning(invitations, [pendingInvitation()]);
    const harness = await build(db);

    const result = await harness.service.getLink("inv-1");

    const rotated = db.updatesTo(invitations).at(-1) as Row;
    expect(rotated.tokenHash).not.toBe(hashInvitationToken(RAW_TOKEN));
    expect(result.acceptUrl).not.toContain(rotated.tokenHash as string);
    expect(JSON.stringify(result)).not.toContain(rotated.tokenHash as string);
  });

  it("revives an expired invitation and returns an acceptUrl", async () => {
    const db = new FakeDb()
      .queueSelect(invitations, [pendingInvitation({ status: "EXPIRED" })])
      .queueSelect(invitations, [])
      .queueUpdateReturning(invitations, [pendingInvitation()]);
    const harness = await build(db);

    const result = await harness.service.getLink("inv-1");

    expect(result.revived).toBe(true);
    expect(result.acceptUrl).toContain("/invitations/accept?token=");
    expect(harness.jobs.enqueue).not.toHaveBeenCalled();
  });

  it("revives a revoked invitation and returns an acceptUrl", async () => {
    const db = new FakeDb()
      .queueSelect(invitations, [pendingInvitation({ status: "REVOKED", revokedAt: NOW })])
      .queueSelect(invitations, [])
      .queueUpdateReturning(invitations, [pendingInvitation()]);
    const harness = await build(db);

    const result = await harness.service.getLink("inv-1");

    expect(result.revived).toBe(true);
    expect(result.acceptUrl).toContain("/invitations/accept?token=");
  });

  it("refuses to get a link for an accepted invitation", async () => {
    const db = new FakeDb().queueSelect(invitations, [
      pendingInvitation({ status: "ACCEPTED", acceptedAt: NOW }),
    ]);
    const harness = await build(db);

    const error = await rejection(harness.service.getLink("inv-1"));

    expect(error).toBeInstanceOf(BadRequestException);
    expect(harness.jobs.enqueue).not.toHaveBeenCalled();
  });

  it("refuses when a live invitation already exists for the address", async () => {
    const db = new FakeDb()
      .queueSelect(invitations, [pendingInvitation({ status: "REVOKED", revokedAt: NOW })])
      .queueSelect(invitations, [pendingInvitation({ invitationId: "inv-live" })]);
    const harness = await build(db);

    const error = await rejection(harness.service.getLink("inv-1"));

    expect(error).toBeInstanceOf(BadRequestException);
    expect(harness.jobs.enqueue).not.toHaveBeenCalled();
  });

  it("404s on an unknown invitation id", async () => {
    const db = new FakeDb().queueSelect(invitations, []);
    const harness = await build(db);

    await expect(harness.service.getLink("nope")).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});

describe("InvitationsService — revoke", () => {
  it("marks a pending invitation revoked", async () => {
    const db = new FakeDb()
      .queueSelect(invitations, [pendingInvitation()])
      .queueUpdateReturning(invitations, [
        pendingInvitation({ status: "REVOKED", revokedAt: NOW }),
      ]);
    const harness = await build(db);

    const result = await harness.service.revoke("inv-1");

    expect(result.alreadyRevoked).toBe(false);
    expect(result.status).toBe("REVOKED");
  });

  it("is idempotent for an already revoked invitation", async () => {
    const db = new FakeDb().queueSelect(invitations, [
      pendingInvitation({ status: "REVOKED", revokedAt: NOW }),
    ]);
    const harness = await build(db);

    const result = await harness.service.revoke("inv-1");

    expect(result.alreadyRevoked).toBe(true);
    expect(
      db.updatesTo(invitations).filter((row) => row.status === "REVOKED"),
    ).toHaveLength(0);
  });

  it("refuses to revoke an accepted invitation", async () => {
    const db = new FakeDb().queueSelect(invitations, [
      pendingInvitation({ status: "ACCEPTED" }),
    ]);
    const harness = await build(db);

    await expect(harness.service.revoke("inv-1")).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});

describe("InvitationsService — createMany", () => {
  it("issues a hashed single-use token with a default 14 day expiry", async () => {
    const db = new FakeDb()
      .queueSelect(users, [])
      .queueSelect(invitations, []);
    const harness = await build(db);

    const response = await harness.service.createMany(
      BATCH_ID,
      { emails: ["New.Person@Example.Test"] },
      ADMIN_ID,
    );

    expect(response.summary.invited).toBe(1);

    const row = db.insertedInto(invitations)[0];
    expect(row.email).toBe("new.person@example.test");
    expect(row.status).toBe("PENDING");
    expect(row.expiresAt).toEqual(new Date(NOW.getTime() + 14 * DAY));
    expect(typeof row.tokenHash).toBe("string");
    expect((row.tokenHash as string)).toHaveLength(64);
    expect(row).not.toHaveProperty("token");
    expect(JSON.stringify(response)).not.toContain(row.tokenHash as string);

    expect(harness.jobs.enqueue).toHaveBeenCalledWith(
      SEND_INVITATION_JOB,
      expect.objectContaining({ invitationId: "inv-new" }),
    );
  });

  it("honours a custom expiry window", async () => {
    const db = new FakeDb()
      .queueSelect(users, [])
      .queueSelect(invitations, []);
    const harness = await build(db);

    await harness.service.createMany(
      BATCH_ID,
      { emails: ["ttl@example.test"], expiresInDays: 3 },
      ADMIN_ID,
    );

    expect(db.insertedInto(invitations)[0].expiresAt).toEqual(
      new Date(NOW.getTime() + 3 * DAY),
    );
  });

  it("is idempotent when a live invitation already exists", async () => {
    const live = pendingInvitation({ invitationId: "inv-live" });
    const db = new FakeDb()
      .queueSelect(users, [])
      .queueSelect(invitations, [live]);
    const harness = await build(db);

    const response = await harness.service.createMany(
      BATCH_ID,
      { emails: ["invitee@example.test"] },
      ADMIN_ID,
    );

    expect(response.results[0]).toMatchObject({
      status: "already_invited",
      invitationId: "inv-live",
    });
    expect(db.insertedInto(invitations)).toHaveLength(0);
    expect(harness.jobs.enqueue).not.toHaveBeenCalled();
  });

  it("falls back to already_invited when the partial unique index fires", async () => {
    const live = pendingInvitation({ invitationId: "inv-live" });
    const db = new FakeDb()
      .queueSelect(users, [])
      .queueSelect(invitations, [])
      .queueSelect(invitations, [live])
      .failNextInsert(invitations, { code: "23505" });
    const harness = await build(db);

    const response = await harness.service.createMany(
      BATCH_ID,
      { emails: ["invitee@example.test"] },
      ADMIN_ID,
    );

    expect(response.results[0]).toMatchObject({
      status: "already_invited",
      invitationId: "inv-live",
    });
    expect(harness.jobs.enqueue).not.toHaveBeenCalled();
  });

  it("enrols an address that already has an account instead of inviting it", async () => {
    const db = new FakeDb().queueSelect(users, [
      { userId: "user-existing", email: "member@example.test" },
    ]);
    const harness = await build(db);

    const response = await harness.service.createMany(
      BATCH_ID,
      { emails: ["member@example.test"] },
      ADMIN_ID,
    );

    expect(response.results[0]).toMatchObject({
      status: "already_enrolled",
      userId: "user-existing",
    });
    expect(db.insertedInto(invitations)).toHaveLength(0);
    expect(harness.enrolments.grant).toHaveBeenCalledWith(
      BATCH_ID,
      "user-existing",
      expect.objectContaining({ source: "ADMIN_GRANT" }),
    );
    expect(harness.enrolments.announceEnrolment).toHaveBeenCalledWith(
      BATCH_ID,
      "user-existing",
    );
  });

  it("rejects an invalid address without writing anything", async () => {
    const db = new FakeDb().queueSelect(users, []);
    const harness = await build(db);

    const response = await harness.service.createMany(
      BATCH_ID,
      { emails: ["not-an-email"] },
      ADMIN_ID,
    );

    expect(response.results[0]).toMatchObject({ status: "invalid" });
    expect(db.insertedInto(invitations)).toHaveLength(0);
    expect(harness.jobs.enqueue).not.toHaveBeenCalled();
  });

  it("sweeps stale invitations to EXPIRED before it reads", async () => {
    const db = new FakeDb()
      .queueSelect(users, [])
      .queueSelect(invitations, []);
    const harness = await build(db);

    await harness.service.createMany(
      BATCH_ID,
      { emails: ["sweep@example.test"] },
      ADMIN_ID,
    );

    expect(db.updatesTo(invitations)[0]).toMatchObject({ status: "EXPIRED" });
  });
});

describe("InvitationsService — list", () => {
  it("sweeps expiries so the admin list shows them as EXPIRED", async () => {
    const db = new FakeDb()
      .queueSelect(invitations, [
        {
          invitation: pendingInvitation({ status: "EXPIRED" }),
          batchTitle: "React Basics",
          batchSlug: "react-basics",
        },
      ])
      .queueSelect(invitations, [{ count: 1 }]);
    const harness = await build(db);

    const page = await harness.service.list({ batchId: BATCH_ID });

    expect(db.updatesTo(invitations)[0]).toMatchObject({ status: "EXPIRED" });
    expect(page.data[0]).toMatchObject({
      status: "EXPIRED",
      batchTitle: "React Basics",
    });
    expect(page.data[0]).not.toHaveProperty("tokenHash");
    expect(page.pagination.total).toBe(1);
  });
});
