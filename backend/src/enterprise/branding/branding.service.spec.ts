import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import * as schema from "../../database/schema";
import { Clock } from "../../common/clock";
import { BrandingService } from "./branding.service";
import { ConfigureBrandingDto } from "./dto/configure-branding.dto";

const DTO: ConfigureBrandingDto = {
  name: "Acme Learning",
} as ConfigureBrandingDto;

function buildService(selectResults: unknown[][]) {
  const queue = [...selectResults];
  const onConflictDoUpdate = jest.fn().mockResolvedValue(undefined);
  const values = jest.fn().mockReturnValue({ onConflictDoUpdate });
  const insert = jest.fn().mockReturnValue({ values });
  const select = jest.fn().mockReturnValue({
    from: jest.fn().mockReturnValue({
      where: jest.fn().mockReturnValue({
        limit: jest.fn().mockImplementation(() => Promise.resolve(queue.shift() ?? [])),
      }),
    }),
  });

  const db = { select, insert } as unknown as PostgresJsDatabase<typeof schema>;
  const clock: Clock = {
    now: () => new Date("2026-01-01T00:00:00.000Z"),
    epochMillis: () => Date.parse("2026-01-01T00:00:00.000Z"),
  };

  return { service: new BrandingService(db, clock), insert, values };
}

describe("BrandingService › configure", () => {
  it("refuses a whitespace company id before writing anything", async () => {
    const { service, insert } = buildService([]);

    await expect(
      service.configure(" ", DTO, "admin-1", "PLATFORM_ADMIN"),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(insert).not.toHaveBeenCalled();
  });

  it("refuses a company that does not exist", async () => {
    const { service, insert } = buildService([[]]);

    await expect(
      service.configure("ghost-company", DTO, "admin-1", "PLATFORM_ADMIN"),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(insert).not.toHaveBeenCalled();
  });

  it("still forbids a corporate admin reaching another company", async () => {
    const { service, insert } = buildService([[{ companyId: "company-2" }]]);

    await expect(
      service.configure("company-1", DTO, "admin-1", "CORPORATE_ADMIN"),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(insert).not.toHaveBeenCalled();
  });

  it("writes the trimmed company id for a company that exists", async () => {
    const { service, values } = buildService([[{ companyId: "company-1" }]]);

    await service.configure("  company-1  ", DTO, "admin-1", "PLATFORM_ADMIN");

    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({ companyId: "company-1" }),
    );
  });

  it("lets a corporate admin configure their own company", async () => {
    const { service, values } = buildService([
      [{ companyId: "company-1" }],
      [{ companyId: "company-1" }],
    ]);

    await service.configure("company-1", DTO, "admin-1", "CORPORATE_ADMIN");

    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({ companyId: "company-1" }),
    );
  });
});
