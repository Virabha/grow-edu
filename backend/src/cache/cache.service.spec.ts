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

  it("drops a prefix through to the store", async () => {
    await cache.set("categories:a", 1, 60);
    await cache.set("other:b", 2, 60);

    await cache.delByPrefix("categories:");

    await expect(cache.get("categories:a")).resolves.toBeNull();
    await expect(cache.get("other:b")).resolves.toBe(2);
  });
});
