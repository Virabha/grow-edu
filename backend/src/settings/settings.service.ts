import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { CacheService } from '../cache/cache.service';
import {
  SETTINGS_CACHE_PREFIX,
  SETTINGS_CACHE_TTL_SECONDS,
} from './settings.cache';
import { CmsService } from '../cms/cms.service';
import { GROUPS } from './settings.definitions';
import type { FieldSpec, FieldValue, SettingsResponse } from './settings.types';
import { RevalidationService, REVALIDATE_TAGS } from '../site-config/revalidation.service';

const SECRET_MASK = '**redacted**';

function isValueRecord(v: unknown): v is Record<string, FieldValue> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function maskSecrets(
  fields: FieldSpec[],
  values: Record<string, FieldValue>,
): Record<string, FieldValue> {
  const out: Record<string, FieldValue> = { ...values };
  for (const field of fields) {
    if (field.type === 'password') {
      const v = out[field.key];
      if (typeof v === 'string' && v !== '') {
        out[field.key] = SECRET_MASK;
      }
    }
  }
  return out;
}

function applyIncoming(
  fields: FieldSpec[],
  existing: Record<string, FieldValue>,
  incoming: Record<string, FieldValue>,
): Record<string, FieldValue> {
  const merged: Record<string, FieldValue> = { ...existing };
  for (const [key, value] of Object.entries(incoming)) {
    const field = fields.find((f) => f.key === key);
    if (field?.type === 'password' && value === SECRET_MASK) {
      continue;
    }
    merged[key] = value;
  }
  return merged;
}

const TRIMMED_TYPES: ReadonlySet<string> = new Set([
  'text',
  'colour',
  'select',
  'date',
  'image',
]);

function isBlank(value: FieldValue | undefined): boolean {
  return (
    value === undefined ||
    value === null ||
    (typeof value === 'string' && value.trim() === '')
  );
}

function coerceNumber(field: FieldSpec, value: FieldValue): number {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new BadRequestException(`${field.label} must be a number`);
    }
    return value;
  }
  if (typeof value === 'string') {
    const parsed = Number(value.trim());
    if (value.trim() === '' || !Number.isFinite(parsed)) {
      throw new BadRequestException(`${field.label} must be a number`);
    }
    return parsed;
  }
  throw new BadRequestException(`${field.label} must be a number`);
}

function normaliseIncoming(
  fields: FieldSpec[],
  incoming: Record<string, FieldValue>,
): Record<string, FieldValue> {
  const normalised: Record<string, FieldValue> = {};

  for (const [key, raw] of Object.entries(incoming)) {
    const field = fields.find((f) => f.key === key);
    if (!field) {
      normalised[key] = raw;
      continue;
    }

    if (field.type === 'number') {
      if (isBlank(raw)) {
        if (field.required) {
          throw new BadRequestException(`${field.label} is required`);
        }
        normalised[key] = null;
        continue;
      }

      const value = coerceNumber(field, raw);
      if (field.integer === true && !Number.isInteger(value)) {
        throw new BadRequestException(
          `${field.label} must be a whole number`,
        );
      }
      if (field.min !== undefined && value < field.min) {
        throw new BadRequestException(
          field.max !== undefined
            ? `${field.label} must be between ${field.min} and ${field.max}`
            : `${field.label} must be ${field.min} or more`,
        );
      }
      if (field.max !== undefined && value > field.max) {
        throw new BadRequestException(
          field.min !== undefined
            ? `${field.label} must be between ${field.min} and ${field.max}`
            : `${field.label} must be ${field.max} or less`,
        );
      }
      normalised[key] = value;
      continue;
    }

    if (typeof raw === 'string' && TRIMMED_TYPES.has(field.type)) {
      const trimmed = raw.trim();
      if (field.type === 'colour' && trimmed !== '') {
        if (!/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
          throw new BadRequestException(
            `${field.label} must be a valid 6-digit hex colour (e.g. #a1b2c3)`,
          );
        }
      }
      normalised[key] = trimmed;
      continue;
    }

    if (field.type === 'boolean' && typeof raw === 'string') {
      normalised[key] = raw.trim() === 'true';
      continue;
    }

    normalised[key] = raw;
  }

  return normalised;
}

@Injectable()
export class SettingsService {
  constructor(
    private readonly cmsService: CmsService,
    private readonly revalidation: RevalidationService,
    private readonly cache: CacheService,
  ) {}

  async getGroup(group: string): Promise<SettingsResponse> {
    const definition = GROUPS[group];
    if (!definition) {
      throw new NotFoundException(`Unknown settings group: ${group}`);
    }

    return this.cache.getOrSet(
      `${SETTINGS_CACHE_PREFIX}${group}`,
      SETTINGS_CACHE_TTL_SECONDS,
      async () => {
        const stored = await this.loadStored(group);

        const values = { ...definition.defaults, ...stored };
        const masked = maskSecrets(definition.fields, values);

        return {
          group,
          meta: definition.meta,
          fields: definition.fields,
          values: masked,
        };
      },
    );
  }

  async putGroup(
    group: string,
    incoming: Record<string, FieldValue>,
  ): Promise<SettingsResponse> {
    const definition = GROUPS[group];
    if (!definition) {
      throw new NotFoundException(`Unknown settings group: ${group}`);
    }

    const validated = normaliseIncoming(definition.fields, incoming);

    const stored = await this.loadStored(group);
    const existing: Record<string, FieldValue> = { ...definition.defaults, ...stored };

    const merged = applyIncoming(definition.fields, existing, validated);

    await this.cmsService.upsertSiteSetting({
      key: `settings:${group}`,
      value: merged as Record<string, unknown>,
    });

    await this.cache.del(`${SETTINGS_CACHE_PREFIX}${group}`);
    this.revalidation.trigger(REVALIDATE_TAGS.siteConfig);

    return this.getGroup(group);
  }

  private async loadStored(group: string): Promise<Record<string, FieldValue>> {
    const raw: unknown = await this.cmsService.getSiteSetting(`settings:${group}`);
    if (!isValueRecord(raw)) return {};

    const validValue: Record<string, FieldValue> = {};
    for (const [k, v] of Object.entries(raw)) {
      if (
        typeof v === 'string' ||
        typeof v === 'number' ||
        typeof v === 'boolean' ||
        v === null
      ) {
        validValue[k] = v;
      }
    }

    return validValue;
  }
}
