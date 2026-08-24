import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  HttpCode,
  Param,
  Post,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ApiHeader, ApiOperation, ApiTags } from "@nestjs/swagger";

import { Public } from "../../auth/decorators/public.decorator";
import { AppConfigService } from "../../config";
import { JibriBootstrapService } from "./jibri-bootstrap.service";

@ApiTags("webhooks")
@Public()
@Controller("webhooks/jibri")
export class JibriBootstrapController {
  constructor(
    private readonly config: AppConfigService,
    private readonly bootstrap: JibriBootstrapService,
  ) {}

  @Post(":workerId/bootstrap")
  @HttpCode(200)
  @ApiOperation({
    summary: "Exchange a single-use recorder token for its room and upload grant",
  })
  @ApiHeader({ name: "X-Groedu-Recorder-Token", required: true })
  async redeem(
    @Param("workerId") workerId: string,
    @Headers("x-groedu-recorder-token") token: string | undefined,
  ) {
    this.assertEnabled();
    return this.bootstrap.redeem(workerId, requireToken(token));
  }

  @Post(":workerId/recording-started")
  @HttpCode(200)
  @ApiOperation({ summary: "Recorder reports that capture has begun" })
  @ApiHeader({ name: "X-Groedu-Recorder-Token", required: true })
  async started(
    @Param("workerId") workerId: string,
    @Headers("x-groedu-recorder-token") token: string | undefined,
  ) {
    this.assertEnabled();
    return this.bootstrap.markRecording(workerId, requireToken(token));
  }

  @Post(":workerId/uploaded")
  @HttpCode(200)
  @ApiOperation({
    summary: "Recorder reports the Bunny upload outcome for its class",
  })
  @ApiHeader({ name: "X-Groedu-Recorder-Token", required: true })
  async uploaded(
    @Param("workerId") workerId: string,
    @Headers("x-groedu-recorder-token") token: string | undefined,
    @Body() body: unknown,
  ) {
    this.assertEnabled();
    return this.bootstrap.reportUpload(
      parseUploadReport(workerId, body),
      requireToken(token),
    );
  }

  private assertEnabled(): void {
    if (!this.config.jibriEnabled) {
      throw new ServiceUnavailableException(
        "Self-hosted recording is disabled (JIBRI_ENABLED=false)",
      );
    }
  }
}

function requireToken(value: string | undefined): string {
  if (!value || value.length < 16 || value.length > 512) {
    throw new BadRequestException("A recorder token header is required");
  }
  return value;
}

function parseUploadReport(workerId: string, value: unknown) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new BadRequestException("Webhook body must be an object");
  }
  const body = value as Record<string, unknown>;

  if (typeof body.succeeded !== "boolean") {
    throw new BadRequestException("succeeded must be a boolean");
  }

  const durationSeconds = body.durationSeconds;
  if (
    !Number.isSafeInteger(durationSeconds) ||
    (durationSeconds as number) < 0 ||
    (durationSeconds as number) > 24 * 60 * 60
  ) {
    throw new BadRequestException(
      "durationSeconds must be an integer between 0 and 86400",
    );
  }

  const error = body.error;
  if (error !== undefined && typeof error !== "string") {
    throw new BadRequestException("error must be a string when present");
  }

  return {
    workerId,
    succeeded: body.succeeded,
    durationSeconds: durationSeconds as number,
    error: typeof error === "string" ? error.slice(0, 2_000) : undefined,
  };
}
