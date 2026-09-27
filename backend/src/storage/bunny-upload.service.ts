import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { AppConfigService } from '../config';

const BUNNY_STREAM_BASE_URL = 'https://video.bunnycdn.com';
const CREATE_VIDEO_TIMEOUT_MS = 30_000;
const UPLOAD_TIMEOUT_MS = 10 * 60 * 1000;
const MAX_RETRIES = 3;
const BASE_RETRY_DELAY_MS = 2_000;

@Injectable()
export class BunnyUploadService {
  private readonly logger = new Logger(BunnyUploadService.name);
  private readonly apiKey: string;
  private readonly libraryId: string;
  private readonly baseUrl: string;

  constructor(private readonly config: AppConfigService) {
    this.apiKey = this.config.bunnyStreamApiKey ?? '';
    this.libraryId = this.config.bunnyStreamLibraryId ?? '';
    this.baseUrl = BUNNY_STREAM_BASE_URL;
  }

  async uploadVideo(options: {
    buffer: Buffer;
    fileName: string;
    title: string;
  }): Promise<{ videoId: string; videoUrl: string }> {
    if (!this.apiKey || !this.libraryId) {
      throw new ServiceUnavailableException(
        'Bunny Stream is not configured. Set BUNNY_STREAM_API_KEY and BUNNY_STREAM_LIBRARY_ID.',
      );
    }

    const videoId = await this.createVideoObject(options.title);
    await this.uploadBuffer(videoId, options.buffer, options.fileName);

    const videoUrl = `https://iframe.mediadelivery.net/embed/${this.libraryId}/${videoId}`;
    this.logger.log(`Uploaded ${options.fileName} to Bunny Stream as ${videoId}`);

    return { videoId, videoUrl };
  }

  private async createVideoObject(title: string): Promise<string> {
    const url = `${this.baseUrl}/library/${this.libraryId}/videos`;

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), CREATE_VIDEO_TIMEOUT_MS);

      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            AccessKey: this.apiKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ title }),
          signal: controller.signal,
        });

        clearTimeout(timer);

        if (!response.ok) {
          const body = await response.text();
          throw new Error(`Bunny Stream create video failed (${response.status}): ${body}`);
        }

        const data = (await response.json()) as { guid: string };
        return data.guid;
      } catch (error) {
        clearTimeout(timer);

        if (attempt === MAX_RETRIES) {
          this.logger.error(`Failed to create video on Bunny Stream after ${MAX_RETRIES} attempts: ${error}`);
          throw new ServiceUnavailableException(
            'Could not create video object on Bunny Stream. Please try again.',
          );
        }

        this.logger.warn(`Create video attempt ${attempt}/${MAX_RETRIES} failed, retrying: ${error}`);
        await this.sleep(BASE_RETRY_DELAY_MS * attempt);
      }
    }

    throw new ServiceUnavailableException('Failed to create video on Bunny Stream.');
  }

  private async uploadBuffer(videoId: string, buffer: Buffer, fileName: string): Promise<void> {
    const url = `${this.baseUrl}/library/${this.libraryId}/videos/${videoId}`;

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS);

      try {
        const response = await fetch(url, {
          method: 'PUT',
          headers: {
            AccessKey: this.apiKey,
            'Content-Type': 'application/octet-stream',
          },
          body: new Uint8Array(buffer),
          signal: controller.signal,
        });

        clearTimeout(timer);

        if (!response.ok) {
          const body = await response.text();
          throw new Error(`Bunny Stream upload failed (${response.status}): ${body}`);
        }

        return;
      } catch (error) {
        clearTimeout(timer);

        if (attempt === MAX_RETRIES) {
          this.logger.error(
            `Failed to upload ${fileName} to Bunny Stream after ${MAX_RETRIES} attempts: ${error}`,
          );
          throw new ServiceUnavailableException(
            `Could not upload video to Bunny Stream after ${MAX_RETRIES} attempts.`,
          );
        }

        this.logger.warn(
          `Upload attempt ${attempt}/${MAX_RETRIES} for ${fileName} failed, retrying: ${error}`,
        );
        await this.sleep(BASE_RETRY_DELAY_MS * attempt);
      }
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
