import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { and, asc, eq, ne, sql } from "drizzle-orm";
import { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import { CLOCK, Clock } from "../common/clock";
import { DATABASE_CONNECTION } from "../database/database.module";
import * as schema from "../database/schema";
import { batches, certificateDesigns } from "../database/schema";
import {
  CreateCertificateDesignDto,
  UpdateCertificateDesignDto,
} from "./certificate-design.dto";
import { CertificateDesign, mergeDesign } from "./design";
import { CERTIFICATE_PRESETS, presetByKey } from "./presets";

type DesignRow = typeof certificateDesigns.$inferSelect;

const SEED_PRESETS = ["ivy-collegiate", "oxbridge-classic", "minimal-slate"];

@Injectable()
export class CertificateDesignService {
  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  presets() {
    return CERTIFICATE_PRESETS.map((entry) => ({
      key: entry.key,
      name: entry.name,
      category: entry.category,
      blurb: entry.blurb,
      design: entry.design,
    }));
  }

  async list(includeArchived = false) {
    await this.seedIfEmpty();
    const conditions = includeArchived
      ? []
      : [eq(certificateDesigns.isArchived, false)];
    const rows = await this.db
      .select()
      .from(certificateDesigns)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(asc(certificateDesigns.name));
    return rows.map((row) => this.present(row));
  }

  async read(designId: string) {
    const row = await this.require(designId);
    return this.present(row);
  }

  async create(dto: CreateCertificateDesignDto, actorId: string) {
    const base = dto.presetKey ? presetByKey(dto.presetKey) : undefined;
    if (dto.presetKey && !base) {
      throw new BadRequestException("No such template preset");
    }

    const design = mergeDesign({
      ...(base ? base.design : {}),
      ...((dto.design ?? {}) as Partial<CertificateDesign>),
    });

    const now = this.clock.now();
    const existingCount = await this.count();

    const [row] = await this.db
      .insert(certificateDesigns)
      .values({
        name: dto.name.trim(),
        description: dto.description?.trim() ?? base?.blurb ?? "",
        presetKey: dto.presetKey ?? null,
        design,
        isDefault: existingCount === 0,
        createdBy: actorId,
        createdAt: now,
        updatedAt: now,
      })
      .returning()
      .catch((error: unknown) => {
        if (String(error).includes("certificate_designs_name_key")) {
          throw new BadRequestException(
            "A template with that name already exists",
          );
        }
        throw error;
      });

    return this.present(row);
  }

  async update(designId: string, dto: UpdateCertificateDesignDto) {
    const existing = await this.require(designId);
    const now = this.clock.now();

    if (dto.isArchived === true && existing.isDefault) {
      throw new BadRequestException(
        "This is the default template. Make another one the default before archiving it.",
      );
    }

    const [row] = await this.db
      .update(certificateDesigns)
      .set({
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description.trim() }
          : {}),
        ...(dto.design !== undefined
          ? {
              design: mergeDesign({
                ...(existing.design as Partial<CertificateDesign>),
                ...(dto.design as Partial<CertificateDesign>),
              }),
            }
          : {}),
        ...(dto.isArchived !== undefined ? { isArchived: dto.isArchived } : {}),
        updatedAt: now,
      })
      .where(eq(certificateDesigns.designId, designId))
      .returning()
      .catch((error: unknown) => {
        if (String(error).includes("certificate_designs_name_key")) {
          throw new BadRequestException(
            "A template with that name already exists",
          );
        }
        throw error;
      });

    return this.present(row);
  }

  async remove(designId: string) {
    const existing = await this.require(designId);
    if (existing.isDefault) {
      throw new BadRequestException(
        "This is the default template. Make another one the default before deleting it.",
      );
    }

    const [inUse] = await this.db
      .select({ batchId: batches.batchId })
      .from(batches)
      .where(eq(batches.certificateDesignId, designId))
      .limit(1);
    if (inUse) {
      throw new BadRequestException(
        "A course is still using this template. Point that course at another template first.",
      );
    }

    await this.db
      .delete(certificateDesigns)
      .where(eq(certificateDesigns.designId, designId));
    return { success: true };
  }

  async makeDefault(designId: string) {
    const existing = await this.require(designId);
    if (existing.isArchived) {
      throw new BadRequestException(
        "An archived template cannot be the default",
      );
    }

    await this.db
      .update(certificateDesigns)
      .set({ isDefault: false })
      .where(ne(certificateDesigns.designId, designId));
    const [row] = await this.db
      .update(certificateDesigns)
      .set({ isDefault: true, updatedAt: this.clock.now() })
      .where(eq(certificateDesigns.designId, designId))
      .returning();

    return this.present(row);
  }

  async duplicate(designId: string, actorId: string) {
    const existing = await this.require(designId);
    const now = this.clock.now();

    let name = `${existing.name} copy`;
    for (let attempt = 2; await this.nameTaken(name); attempt += 1) {
      name = `${existing.name} copy ${attempt}`;
    }

    const [row] = await this.db
      .insert(certificateDesigns)
      .values({
        name,
        description: existing.description,
        presetKey: existing.presetKey,
        design: existing.design,
        isDefault: false,
        createdBy: actorId,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    return this.present(row);
  }

  async designFor(batchId: string | null): Promise<CertificateDesign> {
    await this.seedIfEmpty();

    if (batchId) {
      const [batch] = await this.db
        .select({ designId: batches.certificateDesignId })
        .from(batches)
        .where(eq(batches.batchId, batchId))
        .limit(1);

      if (batch?.designId) {
        const [chosen] = await this.db
          .select()
          .from(certificateDesigns)
          .where(eq(certificateDesigns.designId, batch.designId))
          .limit(1);
        if (chosen) return mergeDesign(chosen.design as Partial<CertificateDesign>);
      }
    }

    const [fallback] = await this.db
      .select()
      .from(certificateDesigns)
      .where(
        and(
          eq(certificateDesigns.isDefault, true),
          eq(certificateDesigns.isArchived, false),
        ),
      )
      .limit(1);

    if (fallback) {
      return mergeDesign(fallback.design as Partial<CertificateDesign>);
    }
    return mergeDesign(null);
  }

  async assignToBatch(batchId: string, designId: string | null) {
    if (designId) await this.require(designId);
    const [row] = await this.db
      .update(batches)
      .set({ certificateDesignId: designId, updatedAt: this.clock.now() })
      .where(eq(batches.batchId, batchId))
      .returning({
        batchId: batches.batchId,
        certificateDesignId: batches.certificateDesignId,
      });
    if (!row) throw new NotFoundException("Course not found");
    return row;
  }

  private async seedIfEmpty(): Promise<void> {
    if ((await this.count()) > 0) return;

    const now = this.clock.now();
    const seeds = SEED_PRESETS.map((key) => presetByKey(key)).filter(
      (entry): entry is NonNullable<typeof entry> => entry !== undefined,
    );

    await this.db
      .insert(certificateDesigns)
      .values(
        seeds.map((entry, index) => ({
          name: entry.name,
          description: entry.blurb,
          presetKey: entry.key,
          design: entry.design,
          isDefault: index === 0,
          createdAt: now,
          updatedAt: now,
        })),
      )
      .onConflictDoNothing();
  }

  private async count(): Promise<number> {
    const [row] = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(certificateDesigns);
    return row?.count ?? 0;
  }

  private async nameTaken(name: string): Promise<boolean> {
    const [row] = await this.db
      .select({ designId: certificateDesigns.designId })
      .from(certificateDesigns)
      .where(eq(certificateDesigns.name, name))
      .limit(1);
    return row !== undefined;
  }

  private async require(designId: string): Promise<DesignRow> {
    const [row] = await this.db
      .select()
      .from(certificateDesigns)
      .where(eq(certificateDesigns.designId, designId))
      .limit(1);
    if (!row) throw new NotFoundException("Certificate template not found");
    return row;
  }

  private present(row: DesignRow) {
    return {
      designId: row.designId,
      name: row.name,
      description: row.description,
      presetKey: row.presetKey,
      design: mergeDesign(row.design as Partial<CertificateDesign>),
      isDefault: row.isDefault,
      isArchived: row.isArchived,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
