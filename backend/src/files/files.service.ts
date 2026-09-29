import { Injectable } from "@nestjs/common";
import { CacheService } from "../cache/cache.service";
import { StorageService } from "../storage/storage.service";
import { v4 as uuidv4 } from "uuid";

const FILE_EXISTS_TTL_SECONDS = 300;

@Injectable()
export class FilesService {
  constructor(
    private storageService: StorageService,
    private cache: CacheService,
  ) {}

  async uploadFile(
    file: Buffer,
    contentType: string,
    folder: string = "batches",
  ): Promise<{ url: string; key: string }> {
    const fileExtension = contentType.split("/")[1] || "bin";
    const key = `${folder}/${uuidv4()}.${fileExtension}`;

    await this.storageService.uploadFile(file, key, contentType);
    const url = this.storageService.getCdnUrl(key);
    return { url, key };
  }

  getDownloadUrl(key: string): string {
    if (key.startsWith("http")) return key;
    return this.storageService.getCdnUrl(key);
  }

  async getUrlWithAvailability(
    key: string | null | undefined,
  ): Promise<{ url: string | null; fileMissing: boolean }> {
    if (!key) return { url: null, fileMissing: true };
    const storageKey = this.extractKey(key);
    const exists = await this.cachedFileExists(storageKey);
    return {
      url: exists ? this.getDownloadUrl(storageKey) : null,
      fileMissing: !exists,
    };
  }

  async checkBulkAvailability(keys: string[]): Promise<Map<string, boolean>> {
    const results = await Promise.all(
      keys.map(async (key) => {
        const storageKey = this.extractKey(key);
        const exists = await this.cachedFileExists(storageKey);
        return [key, exists] as const;
      }),
    );
    return new Map(results);
  }

  extractKey(urlOrKey: string): string {
    if (!urlOrKey.startsWith("http")) return urlOrKey;
    try {
      const url = new URL(urlOrKey);
      return url.pathname.startsWith("/")
        ? url.pathname.slice(1)
        : url.pathname;
    } catch {
      return urlOrKey;
    }
  }

  async deleteFile(key: string): Promise<void> {
    const normalizedKey = this.extractKey(key);
    await this.storageService.deleteFile(normalizedKey);
  }

  private cachedFileExists(storageKey: string): Promise<boolean> {
    return this.cache.getOrSet(
      `files:exists:${storageKey}`,
      FILE_EXISTS_TTL_SECONDS,
      () => this.storageService.fileExists(storageKey),
    );
  }
}
