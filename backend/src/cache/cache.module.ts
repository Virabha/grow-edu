import { Global, Logger, Module } from "@nestjs/common";

import { AppConfigService } from "../config";
import { CACHE_STORE, CacheStore } from "./cache-store";
import { CacheService } from "./cache.service";
import { MemoryCacheStore } from "./memory-cache.store";
import { RedisCacheStore, createRedisClient } from "./redis-cache.store";

export function createCacheStore(config: AppConfigService): CacheStore {
  const logger = new Logger("CacheStore");
  const url = config.redisUrl;

  if (url === undefined || url.trim() === "") {
    logger.log("REDIS_URL is not set; using the in-process cache");
    return new MemoryCacheStore();
  }

  try {
    const client = createRedisClient(url);
    client.on("error", (err: Error) => {
      logger.warn(`Redis cache error: ${err.message}`);
    });
    logger.log("Using the Redis cache");
    return new RedisCacheStore(client);
  } catch (err) {
    logger.error(
      `Could not open Redis (${
        err instanceof Error ? err.message : String(err)
      }); falling back to the in-process cache`,
    );
    return new MemoryCacheStore();
  }
}

@Global()
@Module({
  providers: [
    {
      provide: CACHE_STORE,
      inject: [AppConfigService],
      useFactory: createCacheStore,
    },
    CacheService,
  ],
  exports: [CacheService],
})
export class AppCacheModule {}
