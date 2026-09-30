import { INestApplication } from "@nestjs/common";
import { randomUUID } from "crypto";
import * as request from "supertest";

import {
  createTestDatabase,
  truncateAll,
  TestDatabase,
} from "./support/test-database";
import { createTestApp, authHeader, TestActor } from "./support/test-app";
import { TestClock } from "./support/test-clock";
import { createBatch, createUser, enrol } from "./support/factories";
import { users } from "../src/database/schema";

type SentEmail = { to: string; subject: string; html: string };

const DAY = 24 * 60 * 60 * 1000;
const PASSWORD = "correct-horse-battery-staple";

describe("batch invitations (INV-1, INV-6)", () => {
  let database: TestDatabase;
  let app: INestApplication;
  const clock = new TestClock();
  const sent: SentEmail[] = [];

  let admin: TestActor;
  let learner: TestActor;
  let batchId: string;

  beforeAll(async () => {
    database = await createTestDatabase();
    app = await createTestApp(database, clock, [
      {
        token: "EMAIL_PROVIDER",
        value: {
          sendEmail: async (to: string, subject: string, html: string) => {
            sent.push({ to, subject, html });
          },
        },
      },
    ]);
  });

  afterAll(async () => {
    if (app) await app.close();
    if (database) await database.destroy();
  });

  beforeEach(async () => {
    await truncateAll(database);
    clock.set("2026-09-01T09:00:00.000Z");
    sent.length = 0;
    admin = await createUser(database, "PLATFORM_ADMIN");
    learner = await createUser(database, "LEARNER");
    batchId = await createBatch(database, admin.userId);
  });

  function invite(actor: TestActor, body: Record<string, unknown>, id = batchId) {
    return request(app.getHttpServer())
      .post(`/batches/${id}/invitations`)
      .set(...authHeader(app, actor))
      .send(body);
  }

  function listInvitations(actor: TestActor, query = "") {
    return request(app.getHttpServer())
      .get(`/batches/${batchId}/invitations${query}`)
      .set(...authHeader(app, actor));
  }

  function inspect(token: string) {
    return request(app.getHttpServer()).get(
      `/invitations/accept?token=${encodeURIComponent(token)}`,
    );
  }

  function accept(body: Record<string, unknown>) {
    return request(app.getHttpServer()).post("/invitations/accept").send(body);
  }

  function invitesTo(email: string): SentEmail[] {
    return sent.filter((e) => e.to === email);
  }

  function tokenFromLastEmailTo(email: string): string {
    const mail = invitesTo(email).at(-1);
    if (!mail) throw new Error(`No invitation email was sent to ${email}`);
    const match = /invitations\/accept\?token=([^"&]+)/.exec(mail.html);
    if (!match) {
      throw new Error(`No accept link in the email sent to ${email}`);
    }
    return decodeURIComponent(match[1]);
  }

  async function inviteAndReadToken(email: string): Promise<string> {
    await invite(admin, { emails: [email] }).expect(201);
    return tokenFromLastEmailTo(email);
  }

  async function createAccountFor(email: string): Promise<string> {
    const userId = randomUUID();
    await database.db
      .insert(users)
      .values({ userId, email, password: "not-a-real-hash" });
    return userId;
  }

  describe("issuing invitations", () => {
    it("refuses an empty email list", async () => {
      await invite(admin, { emails: [] }).expect(400);
    });

    it("refuses a body with no emails at all", async () => {
      await invite(admin, {}).expect(400);
    });

    it("hides the endpoint from a learner", async () => {
      await invite(learner, { emails: ["someone@example.test"] }).expect(403);
    });

    it("404s on a batch that does not exist", async () => {
      await invite(admin, { emails: ["someone@example.test"] }, "no-such-batch")
        .expect(404);
    });

    it("marks a malformed address invalid without failing the request", async () => {
      const { body } = await invite(admin, {
        emails: ["not-an-email", "  REAL.person@Example.TEST "],
      }).expect(201);

      expect(body.results).toEqual([
        { email: "not-an-email", status: "invalid" },
        expect.objectContaining({
          email: "real.person@example.test",
          status: "invited",
        }),
      ]);
      expect(body.summary).toEqual({
        invited: 1,
        already_enrolled: 0,
        already_invited: 0,
        invalid: 1,
      });
      expect(invitesTo("real.person@example.test")).toHaveLength(1);
    });

    it("is idempotent when the same address is invited twice", async () => {
      const email = "twice@example.test";
      await invite(admin, { emails: [email] }).expect(201);

      const { body } = await invite(admin, { emails: [email] }).expect(201);

      expect(body.results[0].status).toBe("already_invited");
      expect(invitesTo(email)).toHaveLength(1);

      const { body: listed } = await listInvitations(admin).expect(200);
      expect(listed.pagination.total).toBe(1);
    });

    it("collapses duplicate addresses inside one request", async () => {
      const { body } = await invite(admin, {
        emails: ["dup@example.test", "DUP@example.test"],
      }).expect(201);

      expect(body.results).toHaveLength(1);
      expect(body.results[0].status).toBe("invited");
    });

    it("enrols an address that already has an account instead of inviting it", async () => {
      const { body } = await invite(admin, { emails: [learner.email] }).expect(
        201,
      );

      expect(body.results).toEqual([
        {
          email: learner.email,
          status: "already_enrolled",
          userId: learner.userId,
        },
      ]);
      expect(sent.some((e) => e.html.includes("invitations/accept"))).toBe(
        false,
      );

      const { body: enrolled } = await request(app.getHttpServer())
        .get(`/batches/${batchId}/enrollments`)
        .set(...authHeader(app, admin))
        .expect(200);
      expect(enrolled.data.map((r: { userId: string }) => r.userId)).toEqual([
        learner.userId,
      ]);
    });

    it("stays at already_enrolled when the learner is already in the batch", async () => {
      await enrol(database, batchId, learner.userId);

      const { body } = await invite(admin, { emails: [learner.email] }).expect(
        201,
      );
      expect(body.results[0].status).toBe("already_enrolled");
    });

    it("never returns the raw token to the admin", async () => {
      const { body } = await invite(admin, {
        emails: ["secret@example.test"],
      }).expect(201);

      expect(JSON.stringify(body)).not.toContain("token");
    });
  });

  describe("listing invitations", () => {
    it("filters by status and paginates", async () => {
      await invite(admin, {
        emails: ["a@example.test", "b@example.test"],
      }).expect(201);

      const { body: pending } = await listInvitations(
        admin,
        "?status=PENDING&limit=1",
      ).expect(200);
      expect(pending.data).toHaveLength(1);
      expect(pending.pagination.total).toBe(2);
      expect(pending.data[0]).toMatchObject({
        status: "PENDING",
        batchId,
        role: "LEARNER",
      });
      expect(pending.data[0].tokenHash).toBeUndefined();

      const { body: revoked } = await listInvitations(
        admin,
        "?status=REVOKED",
      ).expect(200);
      expect(revoked.data).toHaveLength(0);
    });

    it("reads PENDING rows as EXPIRED once their expiry passes", async () => {
      await invite(admin, { emails: ["stale@example.test"] }).expect(201);
      clock.advance(15 * DAY);

      const { body } = await listInvitations(admin, "?status=EXPIRED").expect(
        200,
      );
      expect(body.data.map((r: { email: string }) => r.email)).toEqual([
        "stale@example.test",
      ]);
    });

    it("hides the list from a learner", async () => {
      await listInvitations(learner).expect(403);
    });
  });

  describe("reading an invitation from its link", () => {
    it("refuses a token that was never issued", async () => {
      await inspect("x".repeat(43)).expect(404);
    });

    it("refuses a token shorter than any real one", async () => {
      await inspect("short").expect(400);
    });

    it("returns the email and batch behind a live token", async () => {
      const token = await inviteAndReadToken("newcomer@example.test");

      const { body } = await inspect(token).expect(200);
      expect(body).toMatchObject({
        email: "newcomer@example.test",
        batchId,
        role: "LEARNER",
        requiresPassword: true,
      });
      expect(body.batchTitle).toEqual(expect.any(String));
      expect(body.batchSlug).toEqual(expect.any(String));
    });

    it("says no password is needed when the address already has an account", async () => {
      const token = await inviteAndReadToken("later@example.test");
      await createAccountFor("later@example.test");

      const { body } = await inspect(token).expect(200);
      expect(body.requiresPassword).toBe(false);
    });

    it("refuses an expired token with the same generic answer", async () => {
      const token = await inviteAndReadToken("expiring@example.test");
      clock.advance(15 * DAY);

      const { body } = await inspect(token).expect(404);
      expect(body.message).toBe("This invitation link is no longer valid.");
    });

    it("refuses a revoked token with the same generic answer", async () => {
      const token = await inviteAndReadToken("revoked@example.test");
      const { body: listed } = await listInvitations(admin).expect(200);

      await request(app.getHttpServer())
        .post(`/invitations/${listed.data[0].invitationId}/revoke`)
        .set(...authHeader(app, admin))
        .expect(200);

      const { body } = await inspect(token).expect(404);
      expect(body.message).toBe("This invitation link is no longer valid.");
    });
  });

  describe("accepting an invitation", () => {
    it("refuses an unknown token", async () => {
      await accept({ token: "y".repeat(43), password: PASSWORD }).expect(404);
    });

    it("refuses an expired token", async () => {
      const token = await inviteAndReadToken("gone@example.test");
      clock.advance(15 * DAY);

      await accept({ token, password: PASSWORD }).expect(404);
    });

    it("refuses a revoked token", async () => {
      const token = await inviteAndReadToken("cancelled@example.test");
      const { body: listed } = await listInvitations(admin).expect(200);
      await request(app.getHttpServer())
        .post(`/invitations/${listed.data[0].invitationId}/revoke`)
        .set(...authHeader(app, admin))
        .expect(200);

      await accept({ token, password: PASSWORD }).expect(404);
    });

    it("refuses to create an account without a password", async () => {
      const token = await inviteAndReadToken("nopass@example.test");

      await accept({ token }).expect(400);
    });

    it("creates the account, enrols it and burns the token", async () => {
      const email = "asha@example.test";
      const token = await inviteAndReadToken(email);

      const { body } = await accept({
        token,
        password: PASSWORD,
        firstName: "Asha",
      }).expect(200);

      expect(body).toMatchObject({
        status: "accepted",
        email,
        batchId,
        accountCreated: true,
      });
      expect(body.userId).toEqual(expect.any(String));

      const { body: session } = await request(app.getHttpServer())
        .post("/auth/login")
        .send({ email, password: PASSWORD })
        .expect(200);

      const { body: mine } = await request(app.getHttpServer())
        .get("/batches/mine")
        .set("Authorization", `Bearer ${session.access_token}`)
        .expect(200);
      expect((mine.data ?? mine).map((b: { batchId: string }) => b.batchId)).toEqual([
        batchId,
      ]);

      const { body: listed } = await listInvitations(
        admin,
        "?status=ACCEPTED",
      ).expect(200);
      expect(listed.data).toHaveLength(1);
      expect(listed.data[0].acceptedAt).not.toBeNull();

      await inspect(token).expect(404);
    });

    it("burns the token on the first accept", async () => {
      const email = "double@example.test";
      const token = await inviteAndReadToken(email);

      await accept({ token, password: PASSWORD }).expect(200);
      await accept({ token, password: PASSWORD }).expect(404);
    });

    it("attaches an address that gained an account since the invite", async () => {
      const email = "signed-up-meanwhile@example.test";
      const token = await inviteAndReadToken(email);
      const userId = await createAccountFor(email);

      const { body } = await accept({ token }).expect(200);

      expect(body).toMatchObject({
        status: "accepted",
        email,
        userId,
        accountCreated: false,
      });
    });
  });

  describe("resending and revoking", () => {
    async function onePending(email: string) {
      await invite(admin, { emails: [email] }).expect(201);
      const { body } = await listInvitations(admin).expect(200);
      return body.data[0] as { invitationId: string; expiresAt: string };
    }

    function resend(actor: TestActor, invitationId: string) {
      return request(app.getHttpServer())
        .post(`/invitations/${invitationId}/resend`)
        .set(...authHeader(app, actor));
    }

    function revoke(actor: TestActor, invitationId: string) {
      return request(app.getHttpServer())
        .post(`/invitations/${invitationId}/revoke`)
        .set(...authHeader(app, actor));
    }

    it("404s on an invitation that does not exist", async () => {
      await resend(admin, "no-such-invitation").expect(404);
      await revoke(admin, "no-such-invitation").expect(404);
    });

    it("hides both actions from a learner", async () => {
      const pending = await onePending("hidden@example.test");
      await resend(learner, pending.invitationId).expect(403);
      await revoke(learner, pending.invitationId).expect(403);
    });

    it("refreshes the expiry, sends again and retires the old token", async () => {
      const email = "again@example.test";
      const pending = await onePending(email);
      const firstToken = tokenFromLastEmailTo(email);

      clock.advance(DAY);
      const { body } = await resend(admin, pending.invitationId).expect(200);

      expect(body.resent).toBe(true);
      expect(new Date(body.expiresAt).getTime()).toBeGreaterThan(
        new Date(pending.expiresAt).getTime(),
      );
      expect(invitesTo(email)).toHaveLength(2);

      const secondToken = tokenFromLastEmailTo(email);
      expect(secondToken).not.toBe(firstToken);
      await inspect(firstToken).expect(404);
      await inspect(secondToken).expect(200);
    });

    it("brings an expired invitation back to life", async () => {
      const email = "revive@example.test";
      const pending = await onePending(email);
      clock.advance(15 * DAY);

      const { body } = await resend(admin, pending.invitationId).expect(200);
      expect(body.status).toBe("PENDING");
      await inspect(tokenFromLastEmailTo(email)).expect(200);
    });

    it("brings a revoked invitation back to life", async () => {
      const email = "stopped@example.test";
      const pending = await onePending(email);
      const firstToken = tokenFromLastEmailTo(email);
      await revoke(admin, pending.invitationId).expect(200);

      const { body } = await resend(admin, pending.invitationId).expect(200);
      expect(body.status).toBe("PENDING");
      expect(body.revived).toBe(true);
      expect(invitesTo(email)).toHaveLength(2);

      await inspect(firstToken).expect(404);
      await inspect(tokenFromLastEmailTo(email)).expect(200);
    });

    it("refuses to resend an accepted invitation", async () => {
      const email = "done@example.test";
      const pending = await onePending(email);
      await accept({
        token: tokenFromLastEmailTo(email),
        password: PASSWORD,
      }).expect(200);

      await resend(admin, pending.invitationId).expect(400);
    });

    it("treats a second revoke as a no-op", async () => {
      const pending = await onePending("twice-revoked@example.test");

      const { body: first } = await revoke(admin, pending.invitationId).expect(
        200,
      );
      const { body: second } = await revoke(admin, pending.invitationId).expect(
        200,
      );

      expect(first.alreadyRevoked).toBe(false);
      expect(second.alreadyRevoked).toBe(true);
      expect(second.status).toBe("REVOKED");
    });

    it("refuses to revoke an accepted invitation", async () => {
      const email = "sealed@example.test";
      const pending = await onePending(email);
      await accept({
        token: tokenFromLastEmailTo(email),
        password: PASSWORD,
      }).expect(200);

      await revoke(admin, pending.invitationId).expect(400);
    });

    it("lets an address be invited again after a revoke", async () => {
      const email = "second-chance@example.test";
      const pending = await onePending(email);
      await revoke(admin, pending.invitationId).expect(200);

      const { body } = await invite(admin, { emails: [email] }).expect(201);
      expect(body.results[0].status).toBe("invited");
      await inspect(tokenFromLastEmailTo(email)).expect(200);
    });
  });

  describe("POST /batches/:batchId/enrollments keeps to existing accounts", () => {
    function addEnrollments(body: Record<string, unknown>) {
      return request(app.getHttpServer())
        .post(`/batches/${batchId}/enrollments`)
        .set(...authHeader(app, admin))
        .send(body);
    }

    it("no longer 400s on an address with no account", async () => {
      const { body } = await addEnrollments({
        emails: ["ghost@example.test"],
      }).expect(201);

      expect(body.results).toEqual([
        { status: "not_a_user", email: "ghost@example.test" },
      ]);
      expect(body.notFoundEmails).toEqual(["ghost@example.test"]);
      expect(body.enrolled).toBe(0);
    });

    it("tells invalid apart from not_a_user, enrolled and already_enrolled", async () => {
      const second = await createUser(database, "LEARNER");
      await enrol(database, batchId, second.userId);

      const { body } = await addEnrollments({
        emails: ["bad@@", "ghost@example.test", learner.email, second.email],
      }).expect(201);

      expect(body.summary).toEqual({
        enrolled: 1,
        already_enrolled: 1,
        not_a_user: 1,
        invalid: 1,
      });
      expect(body.results).toEqual([
        { status: "invalid", email: "bad@@" },
        { status: "not_a_user", email: "ghost@example.test" },
        { status: "enrolled", email: learner.email, userId: learner.userId },
        {
          status: "already_enrolled",
          email: second.email,
          userId: second.userId,
        },
      ]);
    });

    it("reports a user id that is not an account", async () => {
      const { body } = await addEnrollments({
        userIds: ["not-a-real-user"],
      }).expect(201);

      expect(body.results).toEqual([
        { status: "not_a_user", userId: "not-a-real-user" },
      ]);
    });

    it("still refuses a request that names nobody", async () => {
      await addEnrollments({ userIds: [], emails: [] }).expect(400);
    });
  });
});
