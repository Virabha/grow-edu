import { notifications } from "../database/schema";
import { NotificationsService } from "./notifications.service";

interface Captured {
  set?: unknown;
  where?: unknown;
  calls: number;
}

function flattenSql(node: unknown, out: unknown[] = []): unknown[] {
  if (node !== null && typeof node === "object" && "queryChunks" in node) {
    for (const chunk of (node as { queryChunks: unknown[] }).queryChunks) {
      flattenSql(chunk, out);
    }
    return out;
  }
  if (Array.isArray(node)) {
    for (const chunk of node) flattenSql(chunk, out);
    return out;
  }
  out.push(node);
  return out;
}

function updateDb(rows: { id: string }[], captured: Captured) {
  return {
    update: () => {
      captured.calls += 1;
      return {
        set: (values: unknown) => {
          captured.set = values;
          return {
            where: (condition: unknown) => {
              captured.where = condition;
              return { returning: () => Promise.resolve(rows) };
            },
          };
        },
      };
    },
  };
}

function serviceWith(db: unknown): NotificationsService {
  return new NotificationsService(
    db as never,
    undefined as never,
    undefined as never,
    undefined as never,
    undefined as never,
    undefined as never,
    undefined as never,
  );
}

describe("NotificationsService mark-read", () => {
  it("persists read=true for the supplied ids", async () => {
    const captured: Captured = { calls: 0 };
    const service = serviceWith(
      updateDb([{ id: "n1" }, { id: "n2" }], captured),
    );

    const result = await service.markRead("user-1", ["n1", "n2"]);

    expect(result).toEqual({ updated: 2 });
    expect(captured.set).toEqual({ read: true });
  });

  it("scopes the mark-read update to the owning user", async () => {
    const captured: Captured = { calls: 0 };
    const service = serviceWith(updateDb([{ id: "n1" }], captured));

    await service.markRead("user-1", ["n1"]);

    const chunks = flattenSql(captured.where);
    expect(chunks).toContain(notifications.userId);
    expect(chunks).toContain(notifications.notificationId);
  });

  it("does not touch the database for an empty id list", async () => {
    const captured: Captured = { calls: 0 };
    const service = serviceWith(updateDb([], captured));

    const result = await service.markRead("user-1", []);

    expect(result).toEqual({ updated: 0 });
    expect(captured.calls).toBe(0);
  });

  it("reports how many rows mark-all-read actually cleared", async () => {
    const captured: Captured = { calls: 0 };
    const service = serviceWith(
      updateDb([{ id: "n1" }, { id: "n2" }, { id: "n3" }], captured),
    );

    const result = await service.markAllRead("user-1");

    expect(result).toEqual({ updated: 3 });
    expect(captured.set).toEqual({ read: true });
    expect(flattenSql(captured.where)).toContain(notifications.userId);
  });

  it("only clears rows that are still unread", async () => {
    const captured: Captured = { calls: 0 };
    const service = serviceWith(updateDb([], captured));

    await service.markAllRead("user-1");

    expect(flattenSql(captured.where)).toContain(notifications.read);
  });
});
