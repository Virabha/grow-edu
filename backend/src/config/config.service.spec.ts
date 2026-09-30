import type { ConfigService as NestConfigService } from "@nestjs/config";

import { AppConfigService } from "./config.service";
import type { ConfigSchema } from "./config.schema";

function serviceWith(values: Record<string, unknown>): AppConfigService {
  const nest = {
    get: (key: string) => values[key],
  } as unknown as NestConfigService<ConfigSchema, true>;
  return new AppConfigService(nest);
}

describe("AppConfigService CORS allow-list", () => {
  it("merges CORS_ORIGINS with the known app origins and normalises them", () => {
    const service = serviceWith({
      NODE_ENV: "production",
      CORS_ORIGINS: "https://admin.grotutor.com/, https://ADMIN.grotutor.com",
      FRONTEND_URL: "https://grotutor.com",
      LEARNER_URL: "https://grotutor.com",
      ADMIN_URL: "https://admin.grotutor.com",
      BACKEND_URL: "https://api.grotutor.com",
    });

    expect(service.corsOrigins).toEqual([
      "https://admin.grotutor.com",
      "https://grotutor.com",
      "https://api.grotutor.com",
    ]);
  });

  it("drops wildcard entries so a wildcard can never become the allow-list", () => {
    const service = serviceWith({
      NODE_ENV: "production",
      CORS_ORIGINS: "*, https://*.grotutor.com, https://grotutor.com",
      FRONTEND_URL: "https://grotutor.com",
      BACKEND_URL: "https://api.grotutor.com",
    });

    expect(service.corsOrigins).toEqual([
      "https://grotutor.com",
      "https://api.grotutor.com",
    ]);
    expect(service.corsPolicy.allowAnyOrigin).toBe(false);
  });

  it("fails closed in production when nothing usable is configured", () => {
    const service = serviceWith({
      NODE_ENV: "production",
      CORS_ORIGINS: "*",
      FRONTEND_URL: "not-a-url",
      BACKEND_URL: "",
    });

    expect(() => service.corsPolicy).toThrow("CORS is misconfigured");
  });

  it("is permissive only outside production and only when nothing is configured", () => {
    const permissive = serviceWith({
      NODE_ENV: "development",
      FRONTEND_URL: "",
      BACKEND_URL: "",
    });
    expect(permissive.corsPolicy).toEqual({
      allowedOrigins: [],
      allowAnyOrigin: true,
    });

    const configured = serviceWith({
      NODE_ENV: "development",
      FRONTEND_URL: "http://localhost:6002",
      BACKEND_URL: "http://localhost:6000",
    });
    expect(configured.corsPolicy.allowAnyOrigin).toBe(false);
    expect(configured.corsPolicy.allowedOrigins).toEqual([
      "http://localhost:6002",
      "http://localhost:6000",
    ]);
  });
});
