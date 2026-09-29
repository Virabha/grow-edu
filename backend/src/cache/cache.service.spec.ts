import { CacheStore } from "./cache-store";
import { CacheService } from "./cache.service";
import { MemoryCacheStore } from "./memory-cache.store";

function failingStore(): CacheStore {
  return {
    kind: "redis",
    get: () => Promise.reject(new Error("redis is down")),
    set: () => Promise.reject(new Error("redis is down")),
    del: () => Promise.reject(new Error("redis is down")),
    delByPrefix: () => Promise.reject(new Error("redis is down")),
    epoch: () => Promise.reject(new Error("redis is down")),
    bumpEpoch: () => Promise.reject(new Error("redis is down")),
    close: () => Promise.resolve(),
  };
}

describe("CacheService", () => {
  let store: MemoryCacheStore;
  let cache: CacheService;

  beforeEach(() => {
    store = new MemoryCacheStore();
    cache = new CacheService(store);
  });

  afterEach(async () => {
    await cache.onModuleDestroy();
  });

  it("reports the backing store", () => {
    expect(cache.backend).toBe("memory");
  });

  it("loads on a miss and serves the second call from cache", async () => {
    const loader = jest.fn().mockResolvedValue(["a"]);

    await expect(cache.getOrSet("k", 60, loader)).resolves.toEqual(["a"]);
    await expect(cache.getOrSet("k", 60, loader)).resolves.toEqual(["a"]);

    expect(loader).toHaveBeenCalledTimes(1);
    expect(cache.stats()).toMatchObject({ hits: 1, misses: 1 });
  });

  it("collapses concurrent misses into a single load", async () => {
    const loader = jest.fn(
      () =>
        new Promise<string>((resolve) => {
          setTimeout(() => resolve("value"), 10);
        }),
    );

    await expect(
      Promise.all([
        cache.getOrSet("k", 60, loader),
        cache.getOrSet("k", 60, loader),
        cache.getOrSet("k", 60, loader),
      ]),
    ).resolves.toEqual(["value", "value", "value"]);

    expect(loader).toHaveBeenCalledTimes(1);
  });

  it("propagates a loader failure and does not cache it", async () => {
    const loader = jest
      .fn()
      .mockRejectedValueOnce(new Error("upstream"))
      .mockResolvedValueOnce("recovered");

    await expect(cache.getOrSet("k", 60, loader)).rejects.toThrow("upstream");
    await expect(cache.getOrSet("k", 60, loader)).resolves.toBe("recovered");
    expect(loader).toHaveBeenCalledTimes(2);
  });

  it("caches a null-producing loader as an explicit value", async () => {
    const loader = jest.fn().mockResolvedValue(null);

    await expect(cache.getOrSet("k", 60, loader)).resolves.toBeNull();
    await expect(cache.getOrSet("k", 60, loader)).resolves.toBeNull();

    expect(loader).toHaveBeenCalledTimes(2);
  });

  it("keeps serving when the store is unreachable", async () => {
    const degraded = new CacheService(failingStore());
    const loader = jest.fn().mockResolvedValue("live");

    await expect(degraded.getOrSet("k", 60, loader)).resolves.toBe("live");
    await expect(degraded.getOrSet("k", 60, loader)).resolves.toBe("live");
    await expect(degraded.get("k")).resolves.toBeNull();
    await expect(degraded.delByPrefix("k")).resolves.toBeUndefined();

    expect(loader).toHaveBeenCalledTimes(2);
  });

  it("does not cache a value that was loaded before an invalidation", async () => {
    const loader = jest.fn(
      () =>
        new Promise<string>((resolve) => {
          setTimeout(() => resolve("read-before-the-write"), 20);
        }),
    );

    const pending = cache.getOrSet("settings:group:payment", 60, loader);
    await new Promise((resolve) => setTimeout(resolve, 5));
    await cache.delByPrefix("settings:group:");

    await expect(pending).resolves.toBe("read-before-the-write");
    await expect(cache.get("settings:group:payment")).resolves.toBeNull();
  });

  it("does not cache a value invalidated by a single-key delete mid-load", async () => {
    const loader = jest.fn(
      () =>
        new Promise<string>((resolve) => {
          setTimeout(() => resolve("stale"), 20);
        }),
    );

    const pending = cache.getOrSet("k", 60, loader);
    await new Promise((resolve) => setTimeout(resolve, 5));
    await cache.del("k");

    await pending;
    await expect(cache.get("k")).resolves.toBeNull();
  });

  it("skips a manual set whose read predates an invalidation", async () => {
    const guard = await cache.epochToken();
    await cache.delByPrefix("categories:");
    await cache.set("categories:all", ["stale"], 60, guard);

    await expect(cache.get("categories:all")).resolves.toBeNull();
  });

  it("accepts a manual set whose read is still current", async () => {
    const guard = await cache.epochToken();
    await cache.set("categories:all", ["fresh"], 60, guard);

    await expect(cache.get("categories:all")).resolves.toEqual(["fresh"]);
  });

  it("still caches normally when nothing invalidates during the load", async () => {
    const loader = jest.fn().mockResolvedValue("fresh");

    await cache.getOrSet("k", 60, loader);
    await cache.getOrSet("k", 60, loader);

    expect(loader).toHaveBeenCalledTimes(1);
  });

  it("shares invalidation across two instances of the same store", async () => {
    const shared = new MemoryCacheStore();
    const replicaA = new CacheService(shared);
    const replicaB = new CacheService(shared);

    const loader = jest.fn(
      () =>
        new Promise<string>((resolve) => {
          setTimeout(() => resolve("read-before-b-wrote"), 20);
        }),
    );

    const pending = replicaA.getOrSet("batches:list", 300, loader);
    await new Promise((resolve) => setTimeout(resolve, 5));
    await replicaB.delByPrefix("batches:");

    await expect(pending).resolves.toBe("read-before-b-wrote");
    await expect(replicaA.get("batches:list")).resolves.toBeNull();

    await shared.close();
  });

  it("drops a prefix through to the store", async () => {
    await cache.set("categories:a", 1, 60);
    await cache.set("other:b", 2, 60);

    await cache.delByPrefix("categories:");

    await expect(cache.get("categories:a")).resolves.toBeNull();
    await expect(cache.get("other:b")).resolves.toBe(2);
  });
});
