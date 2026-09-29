import { Redis } from "ioredis";

import { CacheStore, decode, encode } from "./cache-store";

const SCAN_COUNT = 500;
const UNLINK_BATCH = 500;

export function createRedisClient(url: string): Redis {
  return new Redis(url, {
    lazyConnect: false,
    enableOfflineQueue: false,
    maxRetriesPerRequest: 2,
    connectTimeout: 5_000,
    keepAlive: 30_000,
    retryStrategy: (attempt) => Math.min(30_000, 200 * 2 ** attempt),
  });
}

export class RedisCacheStore implements CacheStore {
  readonly kind = "redis" as const;

  constructor(
    private readonly client: Redis,
    private readonly namespace = "groedu:",
  ) {}

  async get<T>(key: string): Promise<T | null> {
    const raw = await this.client.get(this.scoped(key));
    if (raw === null) return null;
    return decode<T>(raw);
  }

  async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    if (ttlSeconds <= 0) return;
    await this.client.set(
      this.scoped(key),
      encode(value),
      "EX",
      Math.max(1, Math.ceil(ttlSeconds)),
    );
  }

  async del(key: string): Promise<void> {
    await this.client.unlink(this.scoped(key));
  }

  async delByPrefix(prefix: string): Promise<void> {
    const match = `${this.scoped(prefix)}*`;
    let cursor = "0";
    do {
      const [next, keys] = await this.client.scan(
        cursor,
        "MATCH",
        match,
        "COUNT",
        SCAN_COUNT,
      );
      cursor = next;
      for (let i = 0; i < keys.length; i += UNLINK_BATCH) {
        await this.client.unlink(...keys.slice(i, i + UNLINK_BATCH));
      }
    } while (cursor !== "0");
  }

  async epoch(): Promise<number> {
    const raw = await this.client.get(this.epochKey());
    if (raw === null) return 0;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  async bumpEpoch(): Promise<number> {
    return this.client.incr(this.epochKey());
  }

  async close(): Promise<void> {
    await this.client.quit().catch(() => this.client.disconnect());
  }

  private scoped(key: string): string {
    return `${this.namespace}${key}`;
  }

  private epochKey(): string {
    return `${this.namespace.replace(/:$/, "")}|epoch`;
  }
}
