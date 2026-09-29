export const CACHE_STORE = "CACHE_STORE";

export interface CacheStore {
  readonly kind: "memory" | "redis";
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown, ttlSeconds: number): Promise<void>;
  del(key: string): Promise<void>;
  delByPrefix(prefix: string): Promise<void>;
  epoch(): Promise<number>;
  bumpEpoch(): Promise<number>;
  close(): Promise<void>;
}

export function encode(value: unknown): string {
  return JSON.stringify(value === undefined ? null : value);
}

export function decode<T>(raw: string): T | null {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}
