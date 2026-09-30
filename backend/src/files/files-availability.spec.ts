import { FilesService } from "./files.service";
import type { CacheService } from "../cache/cache.service";
import type { FileExistence, StorageService } from "../storage/storage.service";

function makeCache() {
  const store = new Map<string, { value: unknown; ttl: number }>();
  const get = jest.fn((key: string) =>
    Promise.resolve(store.has(key) ? store.get(key)!.value : null),
  );
  const set = jest.fn((key: string, value: unknown, ttl: number) => {
    store.set(key, { value, ttl });
    return Promise.resolve();
  });
  const getOrSet = jest.fn();
  return {
    cache: { get, set, getOrSet } as unknown as CacheService,
    store,
    get,
    set,
  };
}

function makeService(existence: FileExistence | FileExistence[]) {
  const sequence = Array.isArray(existence) ? [...existence] : null;
  const checkFileExistence = jest.fn(() =>
    Promise.resolve(
      sequence ? (sequence.shift() ?? "unknown") : (existence as FileExistence),
    ),
  );
  const storage = {
    checkFileExistence,
    getCdnUrl: (key: string) => `https://groedu.b-cdn.net/${key}`,
  } as unknown as StorageService;
  const cache = makeCache();
  const service = new FilesService(storage, cache.cache);
  return { service, cache, checkFileExistence };
}

describe("FilesService availability", () => {
  it("returns a URL for an existing file", async () => {
    const { service } = makeService("exists");

    const result = await service.getUrlWithAvailability("documents/a.pdf");

    expect(result).toEqual({
      url: "https://groedu.b-cdn.net/documents/a.pdf",
      fileMissing: false,
      fileAvailability: "available",
    });
  });

  it("reports a genuinely deleted file as missing with no URL", async () => {
    const { service } = makeService("missing");

    const result = await service.getUrlWithAvailability("scaffolds/gone.pdf");

    expect(result).toEqual({
      url: null,
      fileMissing: true,
      fileAvailability: "missing",
    });
  });

  it("does not claim deletion when existence is unknown, and still serves the URL", async () => {
    const { service } = makeService("unknown");

    const result = await service.getUrlWithAvailability("documents/a.pdf");

    expect(result.fileMissing).toBe(false);
    expect(result.fileAvailability).toBe("unknown");
    expect(result.url).toBe("https://groedu.b-cdn.net/documents/a.pdf");
  });

  it("never caches an unknown result", async () => {
    const { service, cache } = makeService("unknown");

    await service.getUrlWithAvailability("documents/a.pdf");

    expect(cache.set).not.toHaveBeenCalled();
    expect(cache.store.size).toBe(0);
  });

  it("recovers on the next call once the outage clears", async () => {
    const { service, checkFileExistence } = makeService(["unknown", "exists"]);

    const first = await service.getUrlWithAvailability("documents/a.pdf");
    const second = await service.getUrlWithAvailability("documents/a.pdf");

    expect(first.fileAvailability).toBe("unknown");
    expect(second.fileAvailability).toBe("available");
    expect(checkFileExistence).toHaveBeenCalledTimes(2);
  });

  it("caches a positive result for 300s and a negative result for only 60s", async () => {
    const positive = makeService("exists");
    await positive.service.getUrlWithAvailability("documents/a.pdf");
    expect(positive.cache.set).toHaveBeenCalledWith(
      "files:availability:documents/a.pdf",
      "available",
      300,
    );

    const negative = makeService("missing");
    await negative.service.getUrlWithAvailability("scaffolds/gone.pdf");
    expect(negative.cache.set).toHaveBeenCalledWith(
      "files:availability:scaffolds/gone.pdf",
      "missing",
      60,
    );
  });

  it("ignores a legacy boolean cache entry instead of trusting it", async () => {
    const { service, cache, checkFileExistence } = makeService("exists");
    cache.store.set("files:availability:documents/a.pdf", {
      value: false,
      ttl: 300,
    });

    const result = await service.getUrlWithAvailability("documents/a.pdf");

    expect(checkFileExistence).toHaveBeenCalled();
    expect(result.fileAvailability).toBe("available");
  });

  it("serves a cached availability without re-probing storage", async () => {
    const { service, checkFileExistence } = makeService("exists");

    await service.getUrlWithAvailability("documents/a.pdf");
    await service.getUrlWithAvailability("documents/a.pdf");

    expect(checkFileExistence).toHaveBeenCalledTimes(1);
  });

  it("treats a null key as missing without touching storage", async () => {
    const { service, checkFileExistence } = makeService("exists");

    const result = await service.getUrlWithAvailability(null);

    expect(result.fileMissing).toBe(true);
    expect(result.fileAvailability).toBe("missing");
    expect(checkFileExistence).not.toHaveBeenCalled();
  });

  it("resolves a full CDN URL back to its storage key before probing", async () => {
    const { service, checkFileExistence } = makeService("exists");

    await service.getUrlWithAvailability(
      "https://groedu.b-cdn.net/documents/a.pdf",
    );

    expect(checkFileExistence).toHaveBeenCalledWith("documents/a.pdf");
  });

  describe("checkBulkAvailability", () => {
    it("maps each key to its tri-state availability", async () => {
      const { service } = makeService(["exists", "missing", "unknown"]);

      const result = await service.checkBulkAvailability([
        "documents/a.pdf",
        "scaffolds/gone.pdf",
        "documents/c.pdf",
      ]);

      expect(result.get("documents/a.pdf")).toBe("available");
      expect(result.get("scaffolds/gone.pdf")).toBe("missing");
      expect(result.get("documents/c.pdf")).toBe("unknown");
    });

    it("probes a duplicated key only once", async () => {
      const { service, checkFileExistence } = makeService("exists");

      const result = await service.checkBulkAvailability([
        "documents/a.pdf",
        "documents/a.pdf",
        "documents/a.pdf",
      ]);

      expect(checkFileExistence).toHaveBeenCalledTimes(1);
      expect(result.size).toBe(1);
    });

    it("dedupes concurrent probes of the same key", async () => {
      const { service, checkFileExistence } = makeService("exists");

      await Promise.all([
        service.getUrlWithAvailability("documents/a.pdf"),
        service.getUrlWithAvailability("documents/a.pdf"),
      ]);

      expect(checkFileExistence).toHaveBeenCalledTimes(1);
    });
  });
});
