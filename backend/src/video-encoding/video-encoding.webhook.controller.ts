import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Logger,
  OnModuleInit,
  Post,
  UnauthorizedException,
} from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { SkipThrottle } from "@nestjs/throttler";
import { timingSafeEqual } from "crypto";
import { AppConfigService } from "../config";
import { VideoEncodingService } from "./video-encoding.service";
import { BunnyWebhookDto } from "./dto/bunny-webhook.dto";
import { bunnyOutcome } from "./bunny-client";
import { Public } from "../auth/decorators/public.decorator";

@ApiTags("video-encoding")
@Controller("video-encoding")
@SkipThrottle()
@Public()
export class VideoEncodingWebhookController implements OnModuleInit {
  private readonly logger = new Logger(VideoEncodingWebhookController.name);

  constructor(
    private readonly videoEncodingService: VideoEncodingService,
    private readonly configService: AppConfigService,
  ) {}

  onModuleInit() {
    if (!this.configService.webhookSecret) {
      const msg =
        "WEBHOOK_SECRET is not configured. The Bunny Stream webhook endpoint will reject every request.";
      if (this.configService.isProduction()) {
        throw new Error(msg);
      }
      this.logger.warn(msg);
    }
  }

  @ApiOperation({
    summary: "Bunny Stream webhook for video encoding completion",
  })
  @ApiResponse({ status: 200, description: "Webhook processed" })
  @ApiResponse({ status: 401, description: "Unauthorized" })
  @Post("webhook")
  @HttpCode(HttpStatus.OK)
  async handleWebhook(
    @Body() body: BunnyWebhookDto,
    @Headers("x-webhook-secret") providedSecret: string | undefined,
  ) {
    const expectedSecret = this.configService.webhookSecret;
    if (!expectedSecret) {
      throw new UnauthorizedException("Webhook secret not configured");
    }
    if (!providedSecret || !safeEqual(providedSecret, expectedSecret)) {
      throw new UnauthorizedException("Invalid webhook secret");
    }

    const { VideoGuid: videoGuid, Status: bunnyStatus } = body;
    const outcome = bunnyOutcome(bunnyStatus);

    if (outcome.settled) {
      await this.videoEncodingService.handleJobCompletion(
        videoGuid,
        outcome.status,
        outcome.status === "FAILED" ? outcome.errorMessage : undefined,
      );
    }

    return { received: true, processed: outcome.settled, videoGuid };
  }
}

function safeEqual(a: string, b: string): boolean {
  const aBuf = Buffer.from(a);
  const bBuf = Buffer.from(b);
  if (aBuf.length !== bBuf.length) return false;
  return timingSafeEqual(aBuf, bBuf);
}
