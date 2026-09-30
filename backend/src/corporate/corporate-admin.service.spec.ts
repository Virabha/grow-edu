import { PgDialect } from 'drizzle-orm/pg-core';

import { rosterSearchCondition } from './corporate-admin.service';

const dialect = new PgDialect();

function render(term: string) {
  const condition = rosterSearchCondition(term);
  if (condition === undefined) {
    throw new Error(`expected a condition for ${JSON.stringify(term)}`);
  }
  return dialect.sqlToQuery(condition);
}

describe('rosterSearchCondition', () => {
  it('builds no condition for an empty or whitespace-only term', () => {
    expect(rosterSearchCondition('')).toBeUndefined();
    expect(rosterSearchCondition('   ')).toBeUndefined();
  });

  it('trims the term before building the pattern', () => {
    const { params } = render('  anita  ');
    expect(params).toEqual(['%anita%', '%anita%', '%anita%']);
  });

  it('treats a literal % as text, not a wildcard', () => {
    const { sql, params } = render('50%');
    expect(params[0]).toBe('%50\\%%');
    expect(sql.toLowerCase()).toContain("escape '\\'");
  });

  it('treats a literal _ as text, not a single-character wildcard', () => {
    const { sql, params } = render('a_b');
    expect(params[0]).toBe('%a\\_b%');
    expect(sql.toLowerCase()).toContain("escape '\\'");
  });

  it('escapes a lone backslash so the pattern stays valid', () => {
    const { params } = render('back\\slash');
    expect(params[0]).toBe('%back\\\\slash%');
  });

  it('escapes %_ together so neither wildcard survives', () => {
    const { params } = render('%_');
    expect(params[0]).toBe('%\\%\\_%');
  });

  it('searches email, first name and last name with the same pattern', () => {
    const { sql, params } = render('anita');
    expect(params).toHaveLength(3);
    expect(sql.toLowerCase()).toContain('"email" ilike');
    expect(sql.toLowerCase()).toContain('"first_name"');
    expect(sql.toLowerCase()).toContain('"last_name"');
  });

  it('attaches an explicit ESCAPE clause to every branch', () => {
    const { sql } = render('anita');
    const occurrences = sql.toLowerCase().split("escape '\\'").length - 1;
    expect(occurrences).toBe(3);
  });
});
