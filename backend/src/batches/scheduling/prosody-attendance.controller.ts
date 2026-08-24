import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  HttpCode,
  Post,
  Req,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { createHmac, timingSafeEqual } from "crypto";
import { ApiHeader, ApiOperation, ApiTags } from "@nestjs/swagger";

import { Public } from "../../auth/decorators/public.decorator";
import { RawBodyRequest } from "../../common/http/raw-body";
import { AppConfigService } from "../../config";
import {
  ProsodyAttendanceService,
  parseProsodyAttendance,
} from "./prosody-attendance.service";

@ApiTags("webhooks")
@Public()
@Controller("webhooks/prosody")
export class ProsodyAttendanceController {
  constructor(
    private readonly config: AppConfigService,
    private readonly attendance: ProsodyAttendanceService,
  ) {}

  @Post("attendance")
  @HttpCode(200)
  @ApiOperation({
    summary: "Record a Jitsi occupant join or leave against a live class",
  })
  @ApiHeader({ name: "X-Groedu-Signature", required: true })
  async receive(
    @Req() request: RawBodyRequest,
    @Headers("x-groedu-signature") signature: string | undefined,
    @Body() body: unknown,
  ) {
    const secret = this.config.jitsiProsodyWebhookSecret;
    if (!secret) {
      throw new ServiceUnavailableException(
        "JITSI_PROSODY_WEBHOOK_SECRET is not configured",
      );
    }
    if (!request.rawBody) {
      throw new BadRequestException("Raw webhook body is unavailable");
    }
    if (!verifySignature(signature, request.rawBody, secret)) {
      throw new UnauthorizedException("Invalid Prosody webhook signature");
    }

    return this.attendance.handle(parseProsodyAttendance(body));
  }
}

function verifySignature(
  header: string | undefined,
  rawBody: Buffer,
  secret: string,
): boolean {
  if (!header) return false;

  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const presented = header.trim().toLowerCase();
  const expectedBuffer = Buffer.from(expected, "utf8");
  const presentedBuffer = Buffer.from(presented, "utf8");
  if (expectedBuffer.length !== presentedBuffer.length) return false;

  return timingSafeEqual(expectedBuffer, presentedBuffer);
}
