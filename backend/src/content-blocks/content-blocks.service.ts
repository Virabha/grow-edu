import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import * as schema from '../database/schema';
import { contentBlocks } from '../database/schema';
import { DATABASE_CONNECTION } from '../database/database.module';
import { CONTENT_BLOCKS, CONTENT_BLOCK_KEYS } from './content-blocks.definitions';
import { RevalidationService, REVALIDATE_TAGS } from '../site-config/revalidation.service';
import type {
  BlockDefinition,
  BlockResponse,
  BlockRow,
  BlockScalar,
  BlockValue,
} from './content-blocks.types';

function isScalar(value: unknown): value is BlockScalar {
  return (
    value === null ||
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  );
}

function coerceField(
  definition: BlockDefinition,
  key: string,
  incoming: unknown,
): BlockValue {
  const field = definition.fields.find((f) => f.key === key);
  if (!field) throw new BadRequestException(`Unknown field "${key}"`);

  if (field.type === 'list') {
    if (!Array.isArray(incoming)) {
      throw new BadRequestException(`"${key}" must be an array of strings`);
    }
    return incoming
      .filter((v): v is string => typeof v === 'string')
      .map((v) => v.trim())
      .filter(Boolean);
  }

  if (field.type === 'repeater') {
    if (!Array.isArray(incoming)) {
      throw new BadRequestException(`"${key}" must be an array of rows`);
    }
    const allowed = new Set((field.itemFields ?? []).map((f) => f.key));
    return incoming
      .filter((row): row is Record<string, unknown> =>
        typeof row === 'object' && row !== null && !Array.isArray(row),
      )
      .map((row) => {
        const cleaned: BlockRow = {};
        for (const [k, v] of Object.entries(row)) {
          if (allowed.has(k) && isScalar(v)) cleaned[k] = v;
        }
        return cleaned;
      })
      .filter((row) => Object.values(row).some((v) => v !== '' && v !== null));
  }

  if (!isScalar(incoming)) {
    throw new BadRequestException(`"${key}" must be a plain value`);
  }
  return incoming;
}

@Injectable()
export class ContentBlocksService {
  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
    private readonly revalidation: RevalidationService,
  ) {}

  private definitionFor(key: string): BlockDefinition {
    const definition = CONTENT_BLOCKS[key];
    if (!definition) throw new NotFoundException(`Unknown content block: ${key}`);
    return definition;
  }

  private async loadStored(key: string): Promise<Record<string, BlockValue>> {
    const [row] = await this.db
      .select({ payload: contentBlocks.payload })
      .from(contentBlocks)
      .where(eq(contentBlocks.key, key))
      .limit(1);
    const payload = row?.payload;
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return {};
    return payload as Record<string, BlockValue>;
  }

  listKeys(): string[] {
    return CONTENT_BLOCK_KEYS;
  }

  async getBlock(key: string): Promise<BlockResponse> {
    const definition = this.definitionFor(key);
    const stored = await this.loadStored(key);
    return {
      key,
      meta: definition.meta,
      fields: definition.fields,
      values: { ...definition.defaults, ...stored },
    };
  }

  async putBlock(
    key: string,
    incoming: Record<string, unknown>,
  ): Promise<BlockResponse> {
    const definition = this.definitionFor(key);
    const stored = await this.loadStored(key);
    const merged: Record<string, BlockValue> = { ...definition.defaults, ...stored };

    for (const [field, value] of Object.entries(incoming)) {
      merged[field] = coerceField(definition, field, value);
    }

    await this.db
      .insert(contentBlocks)
      .values({ key, payload: merged, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: [contentBlocks.organizationId, contentBlocks.key],
        set: { payload: merged, updatedAt: new Date() },
      });

    this.revalidation.trigger(REVALIDATE_TAGS.contentBlocks);
    return this.getBlock(key);
  }

  async getPublicBlocks(): Promise<Record<string, Record<string, BlockValue>>> {
    const rows = await this.db
      .select({ key: contentBlocks.key, payload: contentBlocks.payload })
      .from(contentBlocks);

    const stored = new Map(rows.map((r) => [r.key, r.payload]));
    const out: Record<string, Record<string, BlockValue>> = {};

    for (const [key, definition] of Object.entries(CONTENT_BLOCKS)) {
      const saved = stored.get(key);
      const payload =
        saved && typeof saved === 'object' && !Array.isArray(saved)
          ? (saved as Record<string, BlockValue>)
          : {};
      out[key] = { ...definition.defaults, ...payload };
    }

    return out;
  }
}
