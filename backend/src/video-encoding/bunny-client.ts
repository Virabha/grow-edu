import { Injectable } from '@nestjs/common';
import { AppConfigService } from '../config';

export const BUNNY_CLIENT = 'BUNNY_CLIENT';

export interface BunnyVideoData {
  guid: string;
}

export interface BunnyVideoStatus {
  status: number;
  encodeProgress: number;
  length: number;
}

export interface BunnyClient {
  createVideo(libraryId: string, title: string): Promise<BunnyVideoData>;
  getVideoStatus(libraryId: string, videoId: string): Promise<BunnyVideoStatus>;
  deleteVideo(libraryId: string, videoId: string): Promise<void>;
}

export type BunnyOutcome =
  | { settled: false }
  | { settled: true; status: 'COMPLETED' }
  | { settled: true; status: 'FAILED'; errorMessage: string };

export const BUNNY_STATUS_FINISHED = 4;
export const BUNNY_STATUS_ENCODE_FAILED = 5;
export const BUNNY_STATUS_UPLOAD_FAILED = 6;

export function bunnyOutcome(code: number): BunnyOutcome {
  switch (code) {
    case BUNNY_STATUS_FINISHED:
      return { settled: true, status: 'COMPLETED' };
    case BUNNY_STATUS_ENCODE_FAILED:
      return {
        settled: true,
        status: 'FAILED',
        errorMessage: 'Video encoding failed',
      };
    case BUNNY_STATUS_UPLOAD_FAILED:
      return {
        settled: true,
        status: 'FAILED',
        errorMessage: 'Video upload failed',
      };
    default:
      return { settled: false };
  }
}

@Injectable()
export class HttpBunnyClient implements BunnyClient {
  private readonly baseUrl = 'https://video.bunnycdn.com';

  constructor(private readonly config: AppConfigService) {}

  async createVideo(libraryId: string, title: string): Promise<BunnyVideoData> {
    const response = await fetch(`${this.baseUrl}/library/${libraryId}/videos`, {
      method: 'POST',
      headers: {
        AccessKey: this.config.bunnyStreamApiKey ?? '',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ title }),
    });
    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Bunny createVideo failed (${response.status}): ${body}`);
    }
    return response.json() as Promise<BunnyVideoData>;
  }

  async getVideoStatus(libraryId: string, videoId: string): Promise<BunnyVideoStatus> {
    const response = await fetch(
      `${this.baseUrl}/library/${libraryId}/videos/${videoId}`,
      { headers: { AccessKey: this.config.bunnyStreamApiKey ?? '' } },
    );
    if (!response.ok) {
      throw new Error(`Bunny getVideoStatus failed (${response.status})`);
    }
    return response.json() as Promise<BunnyVideoStatus>;
  }

  async deleteVideo(libraryId: string, videoId: string): Promise<void> {
    const response = await fetch(
      `${this.baseUrl}/library/${libraryId}/videos/${videoId}`,
      {
        method: 'DELETE',
        headers: { AccessKey: this.config.bunnyStreamApiKey ?? '' },
      },
    );
    if (!response.ok && response.status !== 404) {
      const body = await response.text();
      throw new Error(`Bunny deleteVideo failed (${response.status}): ${body}`);
    }
  }
}
