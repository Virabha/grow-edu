import { BadRequestException } from "@nestjs/common";
import { createHmac } from "crypto";

import { AppConfigService } from "../../config";
import { RawBodyRequest } from "../../common/http/raw-body";
import { ProsodyAttendanceController } from "./prosody-attendance.controller";
import {
  ProsodyAttendanceService,
  parseProsodyAttendance,
} from "./prosody-attendance.service";

const SECRET = "prosody-webhook-secret-value-32-chars";

function body(overrides: Record<string, unknown> = {}) {
  return {
    event: "occupant-joined",
    room: "groedu-session-1",
    userId: "learner-1",
    timestamp: 1_787_000_000,
    ...overrides,
  };
}

function signedRequest(payload: unknown): {
  request: RawBodyRequest;
  signature: string;
} {
  const raw = Buffer.from(JSON.stringify(payload), "utf8");
  return {
    request: { rawBody: raw } as RawBodyRequest,
    signature: createHmac("sha256", SECRET).update(raw).digest("hex"),
  };
}

describe("parseProsodyAttendance", () => {
  it("accepts a well-formed join event", () => {
    const parsed = parseProsodyAttendance(body());
    expect(parsed.event).toBe("occupant-joined");
    expect(parsed.room).toBe("groedu-session-1");
    expect(parsed.occurredAt.getTime()).toBe(1_787_000_000_000);
  });

  it.each([
    ["an unknown event", body({ event: "occupant-kicked" })],
    ["a missing room", body({ room: "" })],
    ["a non-integer timestamp", body({ timestamp: 1.5 })],
    ["a negative timestamp", body({ timestamp: -1 })],
    ["an array body", []],
    ["a null body", null],
  ])("rejects %s", (_label, payload) => {
    expect(() => parseProsodyAttendance(payload)).toThrow(BadRequestException);
  });
});

describe("ProsodyAttendanceController signature checking", () => {
  const config = {
    jitsiProsodyWebhookSecret: SECRET,
  } as unknown as AppConfigService;

  function makeController(handle = jest.fn()) {
    const service = { handle } as unknown as ProsodyAttendanceService;
    return { controller: new ProsodyAttendanceController(config, service), handle };
  }

  it("accepts a correctly signed body", async () => {
    const payload = body();
    const { request, signature } = signedRequest(payload);
    const { controller, handle } = makeController(
      jest.fn().mockResolvedValue({ accepted: true, matched: true }),
    );

    await expect(
      controller.receive(request, signature, payload),
    ).resolves.toEqual({ accepted: true, matched: true });
    expect(handle).toHaveBeenCalledTimes(1);
  });

  it("rejects a tampered body", async () => {
    const { signature } = signedRequest(body());
    const tampered = signedRequest(body({ userId: "someone-else" }));
    const { controller, handle } = makeController();

    await expect(
      controller.receive(tampered.request, signature, body({ userId: "someone-else" })),
    ).rejects.toThrow("Invalid Prosody webhook signature");
    expect(handle).not.toHaveBeenCalled();
  });

  it("rejects a missing signature", async () => {
    const { request } = signedRequest(body());
    const { controller } = makeController();

    await expect(controller.receive(request, undefined, body())).rejects.toThrow(
      "Invalid Prosody webhook signature",
    );
  });

  it("refuses to run unconfigured", async () => {
    const { request, signature } = signedRequest(body());
    const controller = new ProsodyAttendanceController(
      { jitsiProsodyWebhookSecret: undefined } as unknown as AppConfigService,
      { handle: jest.fn() } as unknown as ProsodyAttendanceService,
    );

    await expect(controller.receive(request, signature, body())).rejects.toThrow(
      "JITSI_PROSODY_WEBHOOK_SECRET is not configured",
    );
  });
});
