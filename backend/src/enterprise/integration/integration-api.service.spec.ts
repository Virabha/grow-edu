import { BadRequestException, NotFoundException } from "@nestjs/common";
import { SQL } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";
import { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import * as schema from "../../database/schema";
import { Clock } from "../../common/clock";
import { ALL_COMPANIES, oneCompany } from "../company-scope";
import { IntegrationApiService } from "./integration-api.service";
import { IssueCredentialDto } from "./dto/issue-credential.dto";

const dialect = new PgDialect();
const NOW = new Date("2026-01-01T00:00:00.000Z");

function render(condition: unknown) {
  return dialect.sqlToQuery(condition as SQL);
}

function buildService(credentialRows: unknown[]) {
  const selectWhere = jest.fn().mockReturnValue({
    limit: jest.fn().mockResolvedValue(credentialRows),
  });
  const select = jest.fn().mockReturnValue({
    from: jest.fn().mockReturnValue({ where: selectWhere }),
  });

  const updateWhere = jest.fn().mockResolvedValue(undefined);
  const set = jest.fn().mockReturnValue({ where: updateWhere });
  const update = jest.fn().mockReturnValue({ set });

  const returning = jest.fn().mockResolvedValue([{ credentialId: "cred-1" }]);
  const values = jest.fn().mockReturnValue({ returning });
  const insert = jest.fn().mockReturnValue({ values });

  const db = {
    select,
    update,
    insert,
  } as unknown as PostgresJsDatabase<typeof schema>;
  const clock: Clock = {
    now: () => NOW,
    epochMillis: () => NOW.getTime(),
  };

  return {
    service: new IntegrationApiService(db, clock),
    selectWhere,
    update,
    set,
    updateWhere,
    insert,
    values,
  };
}

describe("IntegrationApiService › issueCredential", () => {
  it("refuses a blank company scope", async () => {
    const { service, insert } = buildService([]);

    await expect(
      service.issueCredential({ companyId: "  ", label: "lms" } as IssueCredentialDto, "admin-1"),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(insert).not.toHaveBeenCalled();
  });

  it("refuses a company that does not exist", async () => {
    const { service, insert } = buildService([]);

    await expect(
      service.issueCredential(
        { companyId: "ghost", label: "lms" } as IssueCredentialDto,
        "admin-1",
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(insert).not.toHaveBeenCalled();
  });
});

describe("IntegrationApiService › revokeCredential", () => {
  it("raises a not-found for an unknown credential instead of succeeding quietly", async () => {
    const { service, update } = buildService([]);

    await expect(
      service.revokeCredential("missing", "admin-1", ALL_COMPANIES),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(update).not.toHaveBeenCalled();
  });

  it("raises a not-found for a blank credential id without querying", async () => {
    const { service, selectWhere, update } = buildService([]);

    await expect(
      service.revokeCredential("  ", "admin-1", ALL_COMPANIES),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(selectWhere).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
  });

  it("carries the company scope into both the lookup and the update", async () => {
    const { service, selectWhere, updateWhere } = buildService([
      { revokedAt: null },
    ]);

    await service.revokeCredential("cred-1", "admin-1", oneCompany("company-1"));

    const lookup = render(selectWhere.mock.calls[0][0]);
    expect(lookup.sql).toContain("company_id");
    expect(lookup.params).toContain("company-1");

    const written = render(updateWhere.mock.calls[0][0]);
    expect(written.sql).toContain("company_id");
    expect(written.params).toContain("company-1");
    expect(written.sql).toContain('"revoked_at" is null');
  });

  it("treats another tenant's credential id as not found", async () => {
    const { service, update } = buildService([]);

    await expect(
      service.revokeCredential("cred-of-company-2", "admin-1", oneCompany("company-1")),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(update).not.toHaveBeenCalled();
  });

  it("stamps the revoking actor and clock when the credential is live", async () => {
    const { service, set } = buildService([{ revokedAt: null }]);

    await service.revokeCredential("cred-1", "admin-1", ALL_COMPANIES);

    expect(set).toHaveBeenCalledWith({ revokedAt: NOW, revokedBy: "admin-1" });
  });

  it("leaves an already revoked credential untouched", async () => {
    const { service, update } = buildService([
      { revokedAt: new Date("2025-06-01T00:00:00.000Z") },
    ]);

    await service.revokeCredential("cred-1", "admin-1", ALL_COMPANIES);

    expect(update).not.toHaveBeenCalled();
  });

  it("rejects a whitespace company scope rather than falling back to unscoped", () => {
    expect(() => oneCompany(" ")).toThrow(BadRequestException);
  });
});
