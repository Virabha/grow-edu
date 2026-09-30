import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from "@nestjs/common";
import { AppConfigService } from "../config";

export type FileExistence = "exists" | "missing" | "unknown";

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly storageBaseUrl: string;
  private readonly zoneName: string;
  private readonly apiKey: string;
  private readonly cdnHostname: string;

  constructor(private configService: AppConfigService) {
    this.zoneName = this.configService.bunnyStorageZoneName || "";
    this.apiKey = this.configService.bunnyStorageApiKey || "";
    this.cdnHostname = this.configService.bunnyCdnHostname || "";

    const explicitBase = this.configService.bunnyStorageBaseUrl;
    if (explicitBase) {
      const withoutTrailingSlash = explicitBase.replace(/\/$/, "");
      this.storageBaseUrl = /^https?:\/\//.test(withoutTrailingSlash)
        ? withoutTrailingSlash
        : `https://${withoutTrailingSlash}`;
    } else {
      const region = this.configService.bunnyStorageRegion;
      const regionPrefix = region ? `${region.toLowerCase()}.` : "";
      this.storageBaseUrl = `https://${regionPrefix}storage.bunnycdn.com`;
    }
  }

  async uploadFile(
    file: Buffer,
    key: string,
    contentType: string,
  ): Promise<string> {
    const url = `${this.storageBaseUrl}/${this.zoneName}/${key}`;

    if (!this.apiKey || !this.zoneName) {
      throw new ServiceUnavailableException(
        "File storage is not configured. Set BUNNY_STORAGE_API_KEY and BUNNY_STORAGE_ZONE_NAME.",
      );
    }

    let response: Response;
    try {
      response = await fetch(url, {
        method: "PUT",
        headers: {
          AccessKey: this.apiKey,
          "Content-Type": contentType,
        },
        body: new Uint8Array(file),
      });
    } catch (cause) {
      this.logger.error(`Bunny Storage unreachable for ${key}`, cause);
      throw new ServiceUnavailableException(
        "Could not reach the file storage service. Please try again.",
      );
    }

    if (!response.ok) {
      const body = await response.text();
      this.logger.error(
        `Bunny Storage upload failed for ${key} (${response.status}): ${body}`,
      );
      if (response.status === 401 || response.status === 403) {
        throw new ServiceUnavailableException(
          "File storage rejected the credentials. Check BUNNY_STORAGE_API_KEY.",
        );
      }
      throw new ServiceUnavailableException(
        `File storage rejected the upload (${response.status}).`,
      );
    }

    this.logger.log(`Uploaded ${key} to Bunny Storage`);
    return key;
  }

  getCdnUrl(key: string): string {
    if (!this.cdnHostname) {
      throw new Error("BUNNY_CDN_HOSTNAME is not configured");
    }
    return `https://${this.cdnHostname}/${key}`;
  }

  async fileExists(key: string): Promise<boolean> {
    const existence = await this.checkFileExistence(key);
    if (existence === "unknown") {
      throw new ServiceUnavailableException(
        `Could not determine whether ${key} exists in storage`,
      );
    }
    return existence === "exists";
  }

  async checkFileExistence(key: string): Promise<FileExistence> {
    if (!this.apiKey || !this.zoneName) {
      this.logger.warn(
        `Cannot check ${key}: BUNNY_STORAGE_API_KEY or BUNNY_STORAGE_ZONE_NAME is not configured`,
      );
      return "unknown";
    }

    const url = `${this.storageBaseUrl}/${this.zoneName}/${key}`;

    let response: Response;
    try {
      response = await fetch(url, {
        method: "GET",
        headers: {
          AccessKey: this.apiKey,
          Range: "bytes=0-0",
        },
      });
    } catch (cause) {
      this.logger.warn(
        `Bunny Storage unreachable while checking ${key}: ${
          cause instanceof Error ? cause.message : String(cause)
        }`,
      );
      return "unknown";
    }

    await this.discardBody(response);

    if (response.status === 200 || response.status === 206) return "exists";
    if (response.status === 404) return "missing";

    this.logger.warn(
      `Bunny Storage returned ${response.status} while checking ${key}; treating existence as unknown`,
    );
    return "unknown";
  }

  private async discardBody(response: Response): Promise<void> {
    try {
      await response.body?.cancel();
    } catch {
      return;
    }
  }

  async deleteFile(key: string): Promise<void> {
    const url = `${this.storageBaseUrl}/${this.zoneName}/${key}`;

    const response = await fetch(url, {
      method: "DELETE",
      headers: {
        AccessKey: this.apiKey,
      },
    });

    if (!response.ok && response.status !== 404) {
      const body = await response.text();
      this.logger.warn(`Bunny Storage delete failed (${response.status}): ${body}`);
    } else {
      this.logger.log(`Deleted ${key} from Bunny Storage`);
    }
  }

  generateImageKey(
    userId: string,
    type: "batch" | "profile" | "lesson",
    id?: string,
  ): string {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 9);
    if (id) {
      return `images/${type}/${userId}/${id}/${timestamp}-${random}.jpg`;
    }
    return `images/${type}/${userId}/${timestamp}-${random}.jpg`;
  }
}
