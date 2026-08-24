import { randomUUID } from "crypto";

import {
  BunnyClient,
  BunnyVideoData,
  BunnyVideoStatus,
} from "../../src/video-encoding/bunny-client";

export interface BunnyStub extends BunnyClient {
  setStatus(videoId: string, status: number, length?: number): void;
  deleted: string[];
  reset(): void;
}

export function makeBunnyStub(): BunnyStub {
  const statuses = new Map<string, BunnyVideoStatus>();
  const deleted: string[] = [];

  return {
    deleted,

    reset() {
      statuses.clear();
      deleted.length = 0;
    },

    setStatus(videoId, status, length = 0) {
      statuses.set(videoId, {
        status,
        encodeProgress: status >= 4 ? 100 : 40,
        length,
      });
    },

    async createVideo(
      _libraryId: string,
      _title: string,
    ): Promise<BunnyVideoData> {
      const guid = randomUUID();
      statuses.set(guid, { status: 2, encodeProgress: 0, length: 0 });
      return { guid };
    },

    async uploadVideoFromUrl(): Promise<{ bytesUploaded: number }> {
      return { bytesUploaded: 0 };
    },

    async getVideoStatus(
      _libraryId: string,
      videoId: string,
    ): Promise<BunnyVideoStatus> {
      const known = statuses.get(videoId);
      if (!known) {
        throw new Error(`Bunny stub has no video ${videoId}`);
      }
      return known;
    },

    async deleteVideo(_libraryId: string, videoId: string): Promise<void> {
      deleted.push(videoId);
      statuses.delete(videoId);
    },
  };
}
