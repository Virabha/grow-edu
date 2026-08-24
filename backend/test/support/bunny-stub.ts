import { randomUUID } from "crypto";

import {
  BunnyClient,
  BunnyVideoData,
  BunnyVideoMissingError,
  BunnyVideoStatus,
} from "../../src/video-encoding/bunny-client";

export interface BunnyStub extends BunnyClient {
  setStatus(videoId: string, status: number, length?: number): void;
  forget(videoId: string): void;
  failStatusWith(videoId: string, error: Error): void;
  deleted: string[];
  reset(): void;
}

export function makeBunnyStub(): BunnyStub {
  const statuses = new Map<string, BunnyVideoStatus>();
  const failures = new Map<string, Error>();
  const deleted: string[] = [];

  return {
    deleted,

    reset() {
      statuses.clear();
      failures.clear();
      deleted.length = 0;
    },

    forget(videoId) {
      statuses.delete(videoId);
      failures.set(videoId, new BunnyVideoMissingError(videoId));
    },

    failStatusWith(videoId, error) {
      failures.set(videoId, error);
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
      const failure = failures.get(videoId);
      if (failure) throw failure;
      const known = statuses.get(videoId);
      if (!known) {
        throw new BunnyVideoMissingError(videoId);
      }
      return known;
    },

    async deleteVideo(_libraryId: string, videoId: string): Promise<void> {
      deleted.push(videoId);
      statuses.delete(videoId);
    },
  };
}
