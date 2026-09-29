import { Inject, Injectable, Logger, OnModuleDestroy } from "@nestjs/common";

import { CACHE_STORE, CacheStore } from "./cache-store";

const DEGRADE_LOG_INTERVAL_MS = 60_000;

@Injectable()
export class CacheService implements OnModuleDestroy {
  private readonly logger = new Logger(CacheService.name);
  private readonly inFlight = new Map<string, Promise<unknown>>();
  private lastDegradeLogAt = 0;
  private invalidations = 0;
  private hits = 0;
  private misses = 0;

  constructor(@Inject(CACHE_STORE) private readonly store: CacheStore) {}

  async onModuleDestroy(): Promise<void> {
    this.inFlight.clear();
    await this.store.close().catch(() => undefined);
  }

  get backend(): CacheStore["kind"] {
    return this.store.kind;
  }

  stats(): { backend: CacheStore["kind"]; hits: number; misses: number } {
    return { backend: this.store.kind, hits: this.hits, misses: this.misses };
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      const value = await this.store.get<T>(key);
      if (value === null) this.misses += 1;
      else this.hits += 1;
      return value;
    } catch (err) {
      this.degraded("get", key, err);
      this.misses += 1;
      return null;
    }
  }

  async epochToken(): Promise<string> {
    let shared = 0;
    try {
      shared = await this.store.epoch();
    } catch (err) {
      this.degraded("epoch", "-", err);
    }
    return `${this.invalidations}:${shared}`;
  }

  async set(
    key: string,
    value: unknown,
    ttlSeconds: number,
    guardToken?: string,
  ): Promise<void> {
    if (guardToken !== undefined && guardToken !== (await this.epochToken())) {
      return;
    }
    try {
      await this.store.set(key, value, ttlSeconds);
    } catch (err) {
      this.degraded("set", key, err);
    }
  }

  async del(key: string): Promise<void> {
    await this.invalidated();
    try {
      await this.store.del(key);
    } catch (err) {
      this.degraded("del", key, err);
    }
  }

  async delByPrefix(prefix: string): Promise<void> {
    await this.invalidated();
    try {
      await this.store.delByPrefix(prefix);
    } catch (err) {
      this.degraded("delByPrefix", prefix, err);
    }
  }

  private async invalidated(): Promise<void> {
    this.invalidations += 1;
    try {
      await this.store.bumpEpoch();
    } catch (err) {
      this.degraded("bumpEpoch", "-", err);
    }
  }

  async getOrSet<T>(
    key: string,
    ttlSeconds: number,
    loader: () => Promise<T>,
  ): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached !== null) return cached;

    const existing = this.inFlight.get(key);
    if (existing !== undefined) return existing as Promise<T>;

    const pending = (async () => {
      try {
        const guardToken = await this.epochToken();
        const loaded = await loader();
        await this.set(key, loaded, ttlSeconds, guardToken);
        return loaded;
      } finally {
        this.inFlight.delete(key);
      }
    })();

    this.inFlight.set(key, pending);
    return pending;
  }

  private degraded(operation: string, key: string, err: unknown): void {
    const now = Date.now();
    if (now - this.lastDegradeLogAt < DEGRADE_LOG_INTERVAL_MS) return;
    this.lastDegradeLogAt = now;
    this.logger.warn(
      `Cache ${operation} failed for "${key}"; serving without cache: ${
        err instanceof Error ? err.message : String(err)
      }`,
    );
  }
}
