import { MemoryCacheStore } from "./memory-cache.store";

describe("MemoryCacheStore", () => {
  let store: MemoryCacheStore;

  afterEach(async () => {
    await store.close();
    jest.restoreAllMocks();
  });

  it("round-trips a value within its ttl", async () => {
    store = new MemoryCacheStore();
    await store.set("k", { a: 1 }, 60);
    await expect(store.get("k")).resolves.toEqual({ a: 1 });
  });

  it("returns null for an unknown key", async () => {
    store = new MemoryCacheStore();
    await expect(store.get("missing")).resolves.toBeNull();
  });

  it("expires an entry once its ttl has passed", async () => {
    store = new MemoryCacheStore();
    const start = 1_000_000;
    const clock = jest.spyOn(Date, "now").mockReturnValue(start);

    await store.set("k", "v", 10);
    clock.mockReturnValue(start + 9_999);
    await expect(store.get("k")).resolves.toBe("v");

    clock.mockReturnValue(start + 10_000);
    await expect(store.get("k")).resolves.toBeNull();
    expect(store.size).toBe(0);
  });

  it("ignores a non-positive ttl instead of caching forever", async () => {
    store = new MemoryCacheStore();
    await store.set("k", "v", 0);
    await expect(store.get("k")).resolves.toBeNull();
  });

  it("hands back a decoupled copy so callers cannot poison the cache", async () => {
    store = new MemoryCacheStore();
    await store.set("k", { nested: { count: 1 } }, 60);

    const first = await store.get<{ nested: { count: number } }>("k");
    if (first === null) throw new Error("expected a cached value");
    first.nested.count = 99;

    await expect(store.get("k")).resolves.toEqual({ nested: { count: 1 } });
  });

  it("evicts the least recently used entry past its bound", async () => {
    store = new MemoryCacheStore(2);
    await store.set("a", 1, 60);
    await store.set("b", 2, 60);
    await store.set("c", 3, 60);

    expect(store.size).toBe(2);
    await expect(store.get("a")).resolves.toBeNull();
    await expect(store.get("b")).resolves.toBe(2);
    await expect(store.get("c")).resolves.toBe(3);
  });

  it("counts a read as recent use when choosing what to evict", async () => {
    store = new MemoryCacheStore(2);
    await store.set("a", 1, 60);
    await store.set("b", 2, 60);

    await store.get("a");
    await store.set("c", 3, 60);

    await expect(store.get("a")).resolves.toBe(1);
    await expect(store.get("b")).resolves.toBeNull();
  });

  it("deletes a single key", async () => {
    store = new MemoryCacheStore();
    await store.set("k", "v", 60);
    await store.del("k");
    await expect(store.get("k")).resolves.toBeNull();
  });

  it("deletes every key under a prefix and leaves the rest", async () => {
    store = new MemoryCacheStore();
    await store.set("categories:all", 1, 60);
    await store.set("categories:public", 2, 60);
    await store.set("batches:all", 3, 60);

    await store.delByPrefix("categories:");

    await expect(store.get("categories:all")).resolves.toBeNull();
    await expect(store.get("categories:public")).resolves.toBeNull();
    await expect(store.get("batches:all")).resolves.toBe(3);
  });
});
