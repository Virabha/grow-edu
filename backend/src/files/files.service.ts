import { Injectable } from "@nestjs/common";
import { CacheService } from "../cache/cache.service";
import { StorageService } from "../storage/storage.service";
import { v4 as uuidv4 } from "uuid";

const FILE_AVAILABLE_TTL_SECONDS = 300;
const FILE_MISSING_TTL_SECONDS = 60;

export type FileAvailability = "available" | "missing" | "unknown";

export interface ResolvedFile {
  url: string | null;
  fileMissing: boolean;
  fileAvailability: FileAvailability;
}

@Injectable()
export class FilesService {
  private readonly availabilityInFlight = new Map<
    string,
    Promise<FileAvailability>
  >();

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
  ): Promise<ResolvedFile> {
    if (!key) {
      return { url: null, fileMissing: true, fileAvailability: "missing" };
    }
    const storageKey = this.extractKey(key);
    const fileAvailability = await this.cachedAvailability(storageKey);
    if (fileAvailability === "missing") {
      return { url: null, fileMissing: true, fileAvailability };
    }
    return {
      url: this.getDownloadUrl(storageKey),
      fileMissing: false,
      fileAvailability,
    };
  }

  async checkBulkAvailability(
    keys: string[],
  ): Promise<Map<string, FileAvailability>> {
    const unique = [...new Set(keys)];
    const results = await Promise.all(
      unique.map(async (key) => {
        const storageKey = this.extractKey(key);
        const availability = await this.cachedAvailability(storageKey);
        return [key, availability] as const;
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

  private async cachedAvailability(
    storageKey: string,
  ): Promise<FileAvailability> {
    const cacheKey = `files:availability:${storageKey}`;
    const cached = await this.cache.get<FileAvailability>(cacheKey);
    if (cached === "available" || cached === "missing") return cached;

    const inFlight = this.availabilityInFlight.get(cacheKey);
    if (inFlight) return inFlight;

    const pending = (async () => {
      try {
        const existence =
          await this.storageService.checkFileExistence(storageKey);
        if (existence === "unknown") return "unknown" as const;
        const availability =
          existence === "exists" ? ("available" as const) : ("missing" as const);
        await this.cache.set(
          cacheKey,
          availability,
          availability === "available"
            ? FILE_AVAILABLE_TTL_SECONDS
            : FILE_MISSING_TTL_SECONDS,
        );
        return availability;
      } finally {
        this.availabilityInFlight.delete(cacheKey);
      }
    })();

    this.availabilityInFlight.set(cacheKey, pending);
    return pending;
  }
}
