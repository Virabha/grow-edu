import type { Request, Response } from "express";

export type RawBodyRequest = Request & { rawBody?: Buffer };

/** Preserve the exact JSON bytes needed by signed webhook integrations. */
export function captureRawBody(
  request: Request,
  _response: Response,
  body: Buffer,
): void {
  (request as RawBodyRequest).rawBody = Buffer.from(body);
}
