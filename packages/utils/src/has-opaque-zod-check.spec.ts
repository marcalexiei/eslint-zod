import { describe, expect, it } from 'vitest';

import { mayRewriteZodValueBetween } from './has-opaque-zod-check.js';
import { readSchema } from './spec-helpers.js';
import { zodImportScope, zodMiniImportScope } from './zod-import-scope.js';

describe(mayRewriteZodValueBetween, () => {
  it.each([
    ['z.string().check(z.minLength(3), z.maxLength(3))', false],
    ['z.string().check(z.minLength(3), z.trim(), z.maxLength(3))', true],
    ['z.string().check(z.minLength(3), z.maxLength(3), z.trim())', false],
    ['z.string().check(z.minLength(3), trimIt, z.maxLength(3))', true],
    ['z.string().check(z.minLength(3), z.maxLength(3), ...checks)', true],
    ['z.string().check(z.minLength(3), z.maxLength(3), z.check(fn))', true],
  ])('%s: %s', (code, expected) => {
    const { schema } = readSchema(code, zodMiniImportScope);
    const [min, max] = schema.constraints.filter(({ name }) => name.endsWith('Length'));
    expect(mayRewriteZodValueBetween(schema, min, max)).toBe(expected);
  });

  it('ignores a check outside the range', () => {
    const { schema } = readSchema(
      'z.string().trim().min(3).max(3).superRefine(fn)',
      zodImportScope,
    );
    const [, min, max, last] = schema.constraints;
    expect(mayRewriteZodValueBetween(schema, min, max)).toBe(false);
    expect(mayRewriteZodValueBetween(schema, null, min)).toBe(true);
    expect(mayRewriteZodValueBetween(schema, min, last)).toBe(true);
  });
});
