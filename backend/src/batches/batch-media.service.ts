import { Injectable } from "@nestjs/common";
import { FilesService } from "../files/files.service";

@Injectable()
export class BatchMediaService {
  constructor(private readonly files: FilesService) {}

  url(key: string | null | undefined): string | null {
    if (!key) return null;
    if (key.startsWith("http")) {
      try {
        const parsed = new URL(key);
        const path = parsed.pathname.startsWith("/")
          ? parsed.pathname.slice(1)
          : parsed.pathname;
        return this.files.getDownloadUrl(path);
      } catch {
        return key;
      }
    }
    return this.files.getDownloadUrl(key);
  }
}
