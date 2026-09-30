import { BadRequestException, NotFoundException } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "../database/schema";
import { companies } from "../database/schema";

export type CompanyScope =
  | { kind: "ALL_COMPANIES" }
  | { kind: "COMPANY"; companyId: string };

export const ALL_COMPANIES: CompanyScope = { kind: "ALL_COMPANIES" };

export function assertCompanyScope(
  companyId: string | undefined | null,
): string {
  const scoped = companyId?.trim() ?? "";
  if (scoped === "") {
    throw new BadRequestException(
      "This request carries no company scope and cannot be answered",
    );
  }
  return scoped;
}

export function oneCompany(companyId: string | undefined | null): CompanyScope {
  return { kind: "COMPANY", companyId: assertCompanyScope(companyId) };
}

export async function resolveCompanyScope(
  db: PostgresJsDatabase<typeof schema>,
  companyId: string | undefined | null,
): Promise<string> {
  const scoped = assertCompanyScope(companyId);

  const [company] = await db
    .select({ companyId: companies.companyId })
    .from(companies)
    .where(eq(companies.companyId, scoped))
    .limit(1);

  if (!company) {
    throw new NotFoundException("Company not found");
  }

  return scoped;
}
