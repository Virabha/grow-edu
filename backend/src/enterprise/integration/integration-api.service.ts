import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { createHash, randomUUID } from "crypto";
import { and, eq, isNull } from "drizzle-orm";
import { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { DATABASE_CONNECTION } from "../../database/database.module";
import * as schema from "../../database/schema";
import {
  batchAttendance,
  batchEnrollments,
  corporateApiCredentials,
  corporateContractBatches,
  corporateContracts,
  corporateSeats,
  users,
} from "../../database/schema";
import { CLOCK, Clock } from "../../common/clock";
import { IssueCredentialDto } from "./dto/issue-credential.dto";
import {
  assertCompanyScope,
  CompanyScope,
  resolveCompanyScope,
} from "../company-scope";

@Injectable()
export class IntegrationApiService {
  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async issueCredential(
    dto: IssueCredentialDto,
    actorId: string,
  ): Promise<{ credentialId: string; key: string }> {
    const companyId = await resolveCompanyScope(this.db, dto.companyId);

    const key = randomUUID();
    const keyHash = createHash("sha256").update(key).digest("hex");
    const now = this.clock.now();

    const [created] = await this.db
      .insert(corporateApiCredentials)
      .values({
        companyId,
        label: dto.label,
        keyHash,
        issuedBy: actorId,
        issuedAt: now,
      })
      .returning({ credentialId: corporateApiCredentials.credentialId });

    return { credentialId: created.credentialId, key };
  }

  async revokeCredential(
    credentialId: string,
    actorId: string,
    scope: CompanyScope,
  ): Promise<void> {
    const id = credentialId?.trim() ?? "";
    if (id === "") {
      throw new NotFoundException("Credential not found");
    }

    const target =
      scope.kind === "COMPANY"
        ? and(
            eq(corporateApiCredentials.credentialId, id),
            eq(corporateApiCredentials.companyId, scope.companyId),
          )
        : eq(corporateApiCredentials.credentialId, id);

    const [existing] = await this.db
      .select({ revokedAt: corporateApiCredentials.revokedAt })
      .from(corporateApiCredentials)
      .where(target)
      .limit(1);

    if (!existing) {
      throw new NotFoundException("Credential not found");
    }
    if (existing.revokedAt) {
      return;
    }

    await this.db
      .update(corporateApiCredentials)
      .set({
        revokedAt: this.clock.now(),
        revokedBy: actorId,
      })
      .where(and(target, isNull(corporateApiCredentials.revokedAt)));
  }

  async listStudents(rawCompanyId: string) {
    const companyId = assertCompanyScope(rawCompanyId);

    const rows = await this.db
      .selectDistinct({
        userId: users.userId,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
      })
      .from(corporateSeats)
      .innerJoin(
        corporateContracts,
        eq(corporateContracts.contractId, corporateSeats.contractId),
      )
      .innerJoin(users, eq(users.userId, corporateSeats.userId))
      .where(
        and(
          eq(corporateContracts.companyId, companyId),
          isNull(corporateSeats.releasedAt),
        ),
      );

    return rows;
  }

  async getStudentProgress(rawCompanyId: string, userId: string) {
    const companyId = assertCompanyScope(rawCompanyId);
    const isMember = await this.isStudentOf(companyId, userId);
    if (!isMember) {
      throw new NotFoundException();
    }

    const enrollments = await this.db
      .select({
        batchId: batchEnrollments.batchId,
        status: batchEnrollments.status,
        source: batchEnrollments.source,
        accessStartsAt: batchEnrollments.accessStartsAt,
        accessEndsAt: batchEnrollments.accessEndsAt,
      })
      .from(batchEnrollments)
      .innerJoin(
        corporateContractBatches,
        eq(corporateContractBatches.batchId, batchEnrollments.batchId),
      )
      .innerJoin(
        corporateContracts,
        eq(corporateContracts.contractId, corporateContractBatches.contractId),
      )
      .where(
        and(
          eq(corporateContracts.companyId, companyId),
          eq(batchEnrollments.userId, userId),
        ),
      );

    return { userId, enrollments };
  }

  async getStudentAttendance(rawCompanyId: string, userId: string) {
    const companyId = assertCompanyScope(rawCompanyId);
    const isMember = await this.isStudentOf(companyId, userId);
    if (!isMember) {
      throw new NotFoundException();
    }

    const records = await this.db
      .select({
        batchId: batchAttendance.batchId,
        sessionId: batchAttendance.sessionId,
        joinedAt: batchAttendance.joinedAt,
        durationSeconds: batchAttendance.durationSeconds,
        source: batchAttendance.source,
      })
      .from(batchAttendance)
      .innerJoin(
        corporateContractBatches,
        eq(corporateContractBatches.batchId, batchAttendance.batchId),
      )
      .innerJoin(
        corporateContracts,
        eq(corporateContracts.contractId, corporateContractBatches.contractId),
      )
      .where(
        and(
          eq(corporateContracts.companyId, companyId),
          eq(batchAttendance.userId, userId),
        ),
      );

    return { userId, records };
  }

  private async isStudentOf(
    companyId: string,
    userId: string,
  ): Promise<boolean> {
    const [row] = await this.db
      .select({ seatId: corporateSeats.seatId })
      .from(corporateSeats)
      .innerJoin(
        corporateContracts,
        eq(corporateContracts.contractId, corporateSeats.contractId),
      )
      .where(
        and(
          eq(corporateContracts.companyId, companyId),
          eq(corporateSeats.userId, userId),
          isNull(corporateSeats.releasedAt),
        ),
      )
      .limit(1);

    return row !== undefined;
  }
}
