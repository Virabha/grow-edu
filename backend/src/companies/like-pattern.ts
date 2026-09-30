import { SQL, sql } from 'drizzle-orm';
import { AnyPgColumn } from 'drizzle-orm/pg-core';

export function escapeLikePattern(term: string): string {
  return term.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
}

export function containsPattern(term: string): string {
  return `%${escapeLikePattern(term.trim())}%`;
}

export function ilikeLiteral(column: AnyPgColumn, pattern: string): SQL {
  return sql`${column} ilike ${pattern} escape '\\'`;
}

export function ilikeLiteralCoalesced(column: AnyPgColumn, pattern: string): SQL {
  return sql`coalesce(${column}, '') ilike ${pattern} escape '\\'`;
}
