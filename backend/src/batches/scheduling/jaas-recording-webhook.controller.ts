import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  HttpCode,
  Inject,
  Post,
  Req,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { ApiHeader, ApiOperation, ApiTags } from "@nestjs/swagger";

import { Public } from "../../auth/decorators/public.decorator";
import { CLOCK, Clock } from "../../common/clock";
import { RawBodyRequest } from "../../common/http/raw-body";
import { AppConfigService } from "../../config";
import {
  JaasRecordingIngestService,
  parseJaasRecordingUploaded,
} from "./jaas-recording-ingest.service";
import { verifyJaasWebhookSignature } from "./jaas-webhook-signature";

@ApiTags("webhooks")
@Public()
@Controller("webhooks/jaas")
export class JaasRecordingWebhookController {
  constructor(
    private readonly config: AppConfigService,
    private readonly ingestService: JaasRecordingIngestService,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({
    summary: "Preserve an 8x8 JaaS RECORDING_UPLOADED event in Bunny Stream",
  })
  @ApiHeader({ name: "X-Jaas-Signature", required: true })
  async receive(
    @Req() request: RawBodyRequest,
    @Headers("x-jaas-signature") signature: string | undefined,
    @Body() body: unknown,
  ) {
    const secret = this.config.jitsiJaasWebhookSecret;
    if (!secret) {
      throw new ServiceUnavailableException(
        "JITSI_JAAS_WEBHOOK_SECRET is not configured",
      );
    }
    if (!request.rawBody) {
      throw new BadRequestException("Raw webhook body is unavailable");
    }

    const valid = verifyJaasWebhookSignature({
      header: signature,
      rawBody: request.rawBody,
      secret,
      nowEpochSeconds: Math.floor(this.clock.epochMillis() / 1_000),
    });
    if (!valid) {
      throw new UnauthorizedException("Invalid or expired JaaS signature");
    }

    return this.ingestService.ingest(parseJaasRecordingUploaded(body));
  }
}
