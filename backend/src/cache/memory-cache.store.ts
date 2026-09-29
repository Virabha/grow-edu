import { CacheStore, decode, encode } from "./cache-store";

export const DEFAULT_MAX_ENTRIES = 5_000;
const SWEEP_INTERVAL_MS = 60_000;

interface Entry {
  payload: string;
  expiresAt: number;
}

export class MemoryCacheStore implements CacheStore {
  readonly kind = "memory" as const;

  private readonly entries = new Map<string, Entry>();
  private readonly sweeper: ReturnType<typeof setInterval>;
  private epochValue = 0;

  constructor(private readonly maxEntries: number = DEFAULT_MAX_ENTRIES) {
    this.sweeper = setInterval(() => this.sweep(), SWEEP_INTERVAL_MS);
    if (typeof this.sweeper.unref === "function") this.sweeper.unref();
  }

  get size(): number {
    return this.entries.size;
  }

  async get<T>(key: string): Promise<T | null> {
    const entry = this.entries.get(key);
    if (entry === undefined) return null;
    if (Date.now() >= entry.expiresAt) {
      this.entries.delete(key);
      return null;
    }
    this.entries.delete(key);
    this.entries.set(key, entry);
    return decode<T>(entry.payload);
  }

  async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    if (ttlSeconds <= 0) return;
    this.entries.delete(key);
    this.entries.set(key, {
      payload: encode(value),
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
    this.evict();
  }

  async del(key: string): Promise<void> {
    this.entries.delete(key);
  }

  async delByPrefix(prefix: string): Promise<void> {
    for (const key of [...this.entries.keys()]) {
      if (key.startsWith(prefix)) this.entries.delete(key);
    }
  }

  async epoch(): Promise<number> {
    return this.epochValue;
  }

  async bumpEpoch(): Promise<number> {
    this.epochValue += 1;
    return this.epochValue;
  }

  async close(): Promise<void> {
    clearInterval(this.sweeper);
    this.entries.clear();
  }

  private evict(): void {
    while (this.entries.size > this.maxEntries) {
      const oldest = this.entries.keys().next();
      if (oldest.done === true) return;
      this.entries.delete(oldest.value);
    }
  }

  private sweep(): void {
    const now = Date.now();
    for (const [key, entry] of this.entries) {
      if (now >= entry.expiresAt) this.entries.delete(key);
    }
  }
}
