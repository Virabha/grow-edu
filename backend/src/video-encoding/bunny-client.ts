import { Injectable } from "@nestjs/common";
import { Readable } from "stream";
import { AppConfigService } from "../config";

export const BUNNY_CLIENT = "BUNNY_CLIENT";

export interface BunnyVideoData {
  guid: string;
}

export interface BunnyVideoStatus {
  status: number;
  encodeProgress: number;
  length: number;
}

export interface BunnySourceUploadResult {
  bytesUploaded: number;
}

export interface BunnyClient {
  createVideo(libraryId: string, title: string): Promise<BunnyVideoData>;
  uploadVideoFromUrl(
    libraryId: string,
    videoId: string,
    sourceUrl: string,
    maxBytes: number,
  ): Promise<BunnySourceUploadResult>;
  getVideoStatus(libraryId: string, videoId: string): Promise<BunnyVideoStatus>;
  deleteVideo(libraryId: string, videoId: string): Promise<void>;
}

export type BunnyOutcome =
  | { settled: false }
  | { settled: true; status: "COMPLETED" }
  | { settled: true; status: "FAILED"; errorMessage: string };

export const BUNNY_STATUS_CREATED = 0;
export const BUNNY_STATUS_FINISHED = 4;
export const BUNNY_STATUS_ENCODE_FAILED = 5;
export const BUNNY_STATUS_UPLOAD_FAILED = 6;

export const ABANDONED_UPLOAD_MESSAGE =
  "The upload never reached the video service. Upload the video again.";

export const MISSING_VIDEO_MESSAGE =
  "The video is no longer held by the video service. Upload the video again.";

export class BunnyVideoMissingError extends Error {
  constructor(videoId: string) {
    super(`Bunny has no video ${videoId}`);
    this.name = "BunnyVideoMissingError";
  }
}

export function bunnyOutcome(code: number): BunnyOutcome {
  switch (code) {
    case BUNNY_STATUS_FINISHED:
      return { settled: true, status: "COMPLETED" };
    case BUNNY_STATUS_ENCODE_FAILED:
      return {
        settled: true,
        status: "FAILED",
        errorMessage: "Video encoding failed",
      };
    case BUNNY_STATUS_UPLOAD_FAILED:
      return {
        settled: true,
        status: "FAILED",
        errorMessage: "Video upload failed",
      };
    default:
      return { settled: false };
  }
}

@Injectable()
export class HttpBunnyClient implements BunnyClient {
  private readonly baseUrl = "https://video.bunnycdn.com";

  constructor(private readonly config: AppConfigService) {}

  async createVideo(libraryId: string, title: string): Promise<BunnyVideoData> {
    const response = await fetch(
      `${this.baseUrl}/library/${libraryId}/videos`,
      {
        method: "POST",
        headers: {
          AccessKey: this.config.bunnyStreamApiKey ?? "",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ title }),
      },
    );
    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Bunny createVideo failed (${response.status}): ${body}`);
    }
    return response.json() as Promise<BunnyVideoData>;
  }

  async uploadVideoFromUrl(
    libraryId: string,
    videoId: string,
    sourceUrl: string,
    maxBytes: number,
  ): Promise<BunnySourceUploadResult> {
    const source = requireSecureSourceUrl(sourceUrl);
    const sourceResponse = await fetch(source, {
      method: "GET",
      redirect: "follow",
    });
    if (!sourceResponse.ok) {
      throw new Error(`Recording download failed (${sourceResponse.status})`);
    }

    requireSecureSourceUrl(sourceResponse.url || source);
    const sourceBody = sourceResponse.body;
    if (!sourceBody) {
      throw new Error("Recording download returned an empty response body");
    }

    const declaredLength = contentLength(sourceResponse.headers);
    if (declaredLength !== null && declaredLength > maxBytes) {
      await sourceBody.cancel();
      throw new Error(
        `Recording source is ${declaredLength} bytes, above the ${maxBytes} byte limit`,
      );
    }

    let bytesUploaded = 0;
    const limitedBody = Readable.from(
      (async function* () {
        for await (const value of sourceBody as AsyncIterable<Uint8Array>) {
          const chunk = Buffer.from(value);
          bytesUploaded += chunk.byteLength;
          if (bytesUploaded > maxBytes) {
            throw new Error(
              `Recording source exceeded the ${maxBytes} byte limit while streaming`,
            );
          }
          yield chunk;
        }
      })(),
    );

    const headers: Record<string, string> = {
      AccessKey: this.config.bunnyStreamApiKey ?? "",
      "Content-Type":
        sourceResponse.headers.get("content-type") ??
        "application/octet-stream",
    };
    if (declaredLength !== null) {
      headers["Content-Length"] = String(declaredLength);
    }

    const uploadRequest: RequestInit & { duplex: "half" } = {
      method: "PUT",
      headers,
      body: limitedBody as unknown as BodyInit,
      duplex: "half",
    };
    const response = await fetch(
      `${this.baseUrl}/library/${encodeURIComponent(libraryId)}/videos/${encodeURIComponent(videoId)}`,
      uploadRequest,
    );
    if (!response.ok) {
      const body = (await response.text()).slice(0, 1_000);
      throw new Error(`Bunny uploadVideo failed (${response.status}): ${body}`);
    }

    return { bytesUploaded };
  }

  async getVideoStatus(
    libraryId: string,
    videoId: string,
  ): Promise<BunnyVideoStatus> {
    const response = await fetch(
      `${this.baseUrl}/library/${libraryId}/videos/${videoId}`,
      { headers: { AccessKey: this.config.bunnyStreamApiKey ?? "" } },
    );
    if (response.status === 404) {
      throw new BunnyVideoMissingError(videoId);
    }
    if (!response.ok) {
      throw new Error(`Bunny getVideoStatus failed (${response.status})`);
    }
    return response.json() as Promise<BunnyVideoStatus>;
  }

  async deleteVideo(libraryId: string, videoId: string): Promise<void> {
    const response = await fetch(
      `${this.baseUrl}/library/${libraryId}/videos/${videoId}`,
      {
        method: "DELETE",
        headers: { AccessKey: this.config.bunnyStreamApiKey ?? "" },
      },
    );
    if (!response.ok && response.status !== 404) {
      const body = await response.text();
      throw new Error(`Bunny deleteVideo failed (${response.status}): ${body}`);
    }
  }
}

function requireSecureSourceUrl(value: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("Recording source URL is invalid");
  }
  if (url.protocol !== "https:" || url.username || url.password) {
    throw new Error(
      "Recording source URL must be an HTTPS URL without credentials",
    );
  }
  return url.toString();
}

function contentLength(headers: Headers): number | null {
  const raw = headers.get("content-length");
  if (raw === null) return null;
  if (!/^\d+$/.test(raw)) {
    throw new Error(
      "Recording source returned an invalid Content-Length header",
    );
  }
  const value = Number(raw);
  if (!Number.isSafeInteger(value)) {
    throw new Error("Recording source Content-Length is too large");
  }
  return value;
}
