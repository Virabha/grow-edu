import { Redis } from "ioredis";

import { RedisCacheStore } from "./redis-cache.store";

class FakeRedis {
  readonly entries = new Map<string, string>();
  readonly ttls = new Map<string, number>();
  scanCalls = 0;
  unlinkCalls = 0;
  quit = jest.fn(() => Promise.resolve("OK"));
  disconnect = jest.fn();

  constructor(private readonly pageSize = 2) {}

  get(key: string): Promise<string | null> {
    return Promise.resolve(this.entries.get(key) ?? null);
  }

  set(
    key: string,
    value: string,
    mode: string,
    ttlSeconds: number,
  ): Promise<"OK"> {
    expect(mode).toBe("EX");
    this.entries.set(key, value);
    this.ttls.set(key, ttlSeconds);
    return Promise.resolve("OK");
  }

  incr(key: string): Promise<number> {
    const next = Number(this.entries.get(key) ?? "0") + 1;
    this.entries.set(key, String(next));
    return Promise.resolve(next);
  }

  unlink(...keys: string[]): Promise<number> {
    this.unlinkCalls += 1;
    let removed = 0;
    for (const key of keys) {
      if (this.entries.delete(key)) removed += 1;
    }
    return Promise.resolve(removed);
  }

  private snapshot: string[] | null = null;

  scan(
    cursor: string,
    _match: string,
    pattern: string,
    _count: string,
    _size: number,
  ): Promise<[string, string[]]> {
    this.scanCalls += 1;

    if (cursor === "0") this.snapshot = [...this.entries.keys()];
    const all = this.snapshot ?? [];
    const start = Number(cursor);
    const page = all.slice(start, start + this.pageSize);
    const exhausted = start + this.pageSize >= all.length;
    const next = exhausted ? "0" : String(start + this.pageSize);
    if (exhausted) this.snapshot = null;

    const regex = new RegExp(
      `^${pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\\\*/g, ".*")}$`,
    );
    return Promise.resolve([next, page.filter((key) => regex.test(key))]);
  }
}

function build(pageSize = 2): { store: RedisCacheStore; client: FakeRedis } {
  const client = new FakeRedis(pageSize);
  const store = new RedisCacheStore(client as unknown as Redis, "groedu:");
  return { store, client };
}

describe("RedisCacheStore", () => {
  it("namespaces every key it writes", async () => {
    const { store, client } = build();
    await store.set("categories:all", { a: 1 }, 60);

    expect([...client.entries.keys()]).toEqual(["groedu:categories:all"]);
  });

  it("round-trips a value", async () => {
    const { store } = build();
    await store.set("k", { nested: [1, 2] }, 60);

    await expect(store.get("k")).resolves.toEqual({ nested: [1, 2] });
  });

  it("returns null for a missing key", async () => {
    const { store } = build();
    await expect(store.get("nope")).resolves.toBeNull();
  });

  it("returns null rather than throwing on corrupt payloads", async () => {
    const { store, client } = build();
    client.entries.set("groedu:k", "{not json");

    await expect(store.get("k")).resolves.toBeNull();
  });

  it("sets a whole-second expiry of at least one second", async () => {
    const { store, client } = build();
    await store.set("a", 1, 0.2);
    await store.set("b", 1, 61.4);

    expect(client.ttls.get("groedu:a")).toBe(1);
    expect(client.ttls.get("groedu:b")).toBe(62);
  });

  it("skips a non-positive ttl entirely", async () => {
    const { store, client } = build();
    await store.set("k", 1, 0);

    expect(client.entries.size).toBe(0);
  });

  it("walks the scan cursor to completion and deletes only the prefix", async () => {
    const { store, client } = build(2);
    for (const key of ["a1", "a2", "a3", "a4", "a5"]) {
      await store.set(`cat:${key}`, 1, 60);
    }
    await store.set("other:keep", 1, 60);

    await store.delByPrefix("cat:");

    expect([...client.entries.keys()]).toEqual(["groedu:other:keep"]);
    expect(client.scanCalls).toBeGreaterThan(1);
  });

  it("terminates when nothing matches the prefix", async () => {
    const { store, client } = build(2);
    await store.set("other:keep", 1, 60);

    await store.delByPrefix("cat:");

    expect([...client.entries.keys()]).toEqual(["groedu:other:keep"]);
    expect(client.unlinkCalls).toBe(0);
  });

  it("deletes a single namespaced key", async () => {
    const { store, client } = build();
    await store.set("k", 1, 60);
    await store.del("k");

    expect(client.entries.size).toBe(0);
  });

  it("starts its shared epoch at zero and bumps it monotonically", async () => {
    const { store } = build();

    await expect(store.epoch()).resolves.toBe(0);
    await expect(store.bumpEpoch()).resolves.toBe(1);
    await expect(store.bumpEpoch()).resolves.toBe(2);
    await expect(store.epoch()).resolves.toBe(2);
  });

  it("keeps the epoch outside the namespace a prefix delete can reach", async () => {
    const { store, client } = build();
    await store.bumpEpoch();
    await store.set("categories:a", 1, 60);

    await store.delByPrefix("");

    expect(await store.epoch()).toBe(1);
    expect([...client.entries.keys()]).toEqual(["groedu|epoch"]);
  });

  it("closes the connection", async () => {
    const { store, client } = build();
    await store.close();

    expect(client.quit).toHaveBeenCalledTimes(1);
  });

  it("falls back to disconnect when quit fails", async () => {
    const { store, client } = build();
    client.quit.mockRejectedValueOnce(new Error("already gone"));

    await store.close();

    expect(client.disconnect).toHaveBeenCalledTimes(1);
  });
});
