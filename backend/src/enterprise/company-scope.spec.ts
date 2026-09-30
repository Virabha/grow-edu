import { BadRequestException, NotFoundException } from "@nestjs/common";
import { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import * as schema from "../database/schema";
import {
  ALL_COMPANIES,
  assertCompanyScope,
  oneCompany,
  resolveCompanyScope,
} from "./company-scope";

function selectingDb(rows: unknown[]) {
  const limit = jest.fn().mockResolvedValue(rows);
  const where = jest.fn().mockReturnValue({ limit });
  const from = jest.fn().mockReturnValue({ where });
  const select = jest.fn().mockReturnValue({ from });
  return {
    db: { select } as unknown as PostgresJsDatabase<typeof schema>,
    select,
    from,
    where,
    limit,
  };
}

describe("assertCompanyScope", () => {
  it.each([undefined, null, "", "   ", "\t\n"])(
    "rejects %p as carrying no company scope",
    (value) => {
      expect(() => assertCompanyScope(value)).toThrow(BadRequestException);
    },
  );

  it("trims a padded id rather than writing the padding", () => {
    expect(assertCompanyScope("  company-1  ")).toBe("company-1");
  });
});

describe("oneCompany", () => {
  it("builds a company-scoped filter from a trimmed id", () => {
    expect(oneCompany(" company-1 ")).toEqual({
      kind: "COMPANY",
      companyId: "company-1",
    });
  });

  it("refuses to build a scope from whitespace", () => {
    expect(() => oneCompany(" ")).toThrow(BadRequestException);
  });

  it("is distinguishable from the unscoped marker", () => {
    expect(ALL_COMPANIES).toEqual({ kind: "ALL_COMPANIES" });
    expect(oneCompany("company-1").kind).toBe("COMPANY");
  });
});

describe("resolveCompanyScope", () => {
  it("returns the trimmed id when the company exists", async () => {
    const { db } = selectingDb([{ companyId: "company-1" }]);
    await expect(resolveCompanyScope(db, " company-1 ")).resolves.toBe(
      "company-1",
    );
  });

  it("rejects a whitespace id before it reaches the database", async () => {
    const { db, select } = selectingDb([{ companyId: "company-1" }]);
    await expect(resolveCompanyScope(db, " ")).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(select).not.toHaveBeenCalled();
  });

  it("raises a not-found for a company that does not exist", async () => {
    const { db } = selectingDb([]);
    await expect(resolveCompanyScope(db, "ghost")).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
