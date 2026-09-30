import { BadRequestException, NotFoundException } from "@nestjs/common";
import { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import * as schema from "../../database/schema";
import { Clock } from "../../common/clock";
import { IdentityService } from "../../auth/identity.service";
import { SsoProvider } from "./sso-provider";
import { SsoService } from "./sso.service";
import { ConfigureSsoDto } from "./dto/configure-sso.dto";

const DTO: ConfigureSsoDto = {
  providerType: "OIDC",
  issuerUrl: "https://idp.example.com",
  clientId: "client-1",
  clientSecret: "secret-1",
} as ConfigureSsoDto;

function buildService(companyRows: unknown[]) {
  const onConflictDoUpdate = jest.fn().mockResolvedValue(undefined);
  const values = jest.fn().mockReturnValue({ onConflictDoUpdate });
  const insert = jest.fn().mockReturnValue({ values });
  const limit = jest.fn().mockResolvedValue(companyRows);
  const select = jest.fn().mockReturnValue({
    from: jest.fn().mockReturnValue({
      where: jest.fn().mockReturnValue({ limit }),
    }),
  });

  const db = { select, insert } as unknown as PostgresJsDatabase<typeof schema>;
  const clock: Clock = {
    now: () => new Date("2026-01-01T00:00:00.000Z"),
    epochMillis: () => Date.parse("2026-01-01T00:00:00.000Z"),
  };
  const provider = { verify: jest.fn() } as unknown as SsoProvider;
  const identities = {
    linkIdentity: jest.fn(),
  } as unknown as IdentityService;

  const service = new SsoService(db, clock, provider, identities);
  return { service, insert, values, onConflictDoUpdate };
}

describe("SsoService › configure", () => {
  it("refuses a blank company id before writing anything", async () => {
    const { service, insert } = buildService([]);

    await expect(service.configure("   ", DTO, "admin-1")).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(insert).not.toHaveBeenCalled();
  });

  it("refuses a company that does not exist", async () => {
    const { service, insert } = buildService([]);

    await expect(
      service.configure("ghost-company", DTO, "admin-1"),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(insert).not.toHaveBeenCalled();
  });

  it("writes the trimmed company id for a company that exists", async () => {
    const { service, values, onConflictDoUpdate } = buildService([
      { companyId: "company-1" },
    ]);

    await service.configure("  company-1  ", DTO, "admin-1");

    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({ companyId: "company-1" }),
    );
    expect(onConflictDoUpdate).toHaveBeenCalled();
  });
});
