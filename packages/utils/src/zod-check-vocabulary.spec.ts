import { describe, expect, it } from 'vitest';

import { readSchema } from './spec-helpers.js';
import {
  canonicalizeZodConstraintName,
  getZodCheckDescriptor,
  isZodChainedCheckName,
} from './zod-check-vocabulary.js';
import { zodMiniImportScope } from './zod-import-scope.js';
import { ZOD_MUTATING_CHECK_NAMES } from './zod-mutating-check-names.js';
import { ZOD_NON_SCHEMA_PRODUCING_METHODS } from './zod-non-schema-producing-methods.js';
import { ZOD_OBJECT_METHODS } from './zod-object-methods.js';
import { ZOD_RECORD_FACTORY_NAMES } from './zod-record-factory-names.js';
import type { ZodSchemaConstraint } from './zod-schema.js';
import { ZOD_STRING_FORMAT_METHODS } from './zod-string-format-methods.js';
import { ZOD_STRING_FORMAT_NAMES } from './zod-string-format-names.js';
import { ZOD_TYPE_CHANGING_METHODS } from './zod-type-changing-methods.js';

/** The first constraint of a `zod` chain. */
function chained(code: string): ZodSchemaConstraint {
  return readSchema(code).schema.constraints[0];
}

/** The constraint a `zod/mini` check adds to `z.string()`. */
function checkArgument(check: string): ZodSchemaConstraint {
  return readSchema(`z.string().check(${check})`, zodMiniImportScope).schema.constraints[0];
}

describe(canonicalizeZodConstraintName, () => {
  it.each([
    ['z.string().min(1)', 'string', 'minLength'],
    ['z.array(z.string()).min(1)', 'array', 'minLength'],
    ['z.number().min(1)', 'number', 'gte'],
    ['z.bigint().min(BigInt(1))', 'bigint', 'gte'],
    ['z.date().min(new Date())', 'date', 'gte'],
    ['z.set(z.string()).min(1)', 'set', 'minSize'],
    ['z.map(z.string(), z.number()).max(1)', 'map', 'maxSize'],
  ] as const)('resolves %s on a %s to `%s`', (code, baseType, canonical) => {
    expect(canonicalizeZodConstraintName(chained(code), baseType)).toBe(canonical);
  });

  it.each([
    ['z.number().step(2)', 'number', 'multipleOf'],
    ['z.string().date()', 'string', 'iso.date'],
    ['z.string().datetime()', 'string', 'iso.datetime'],
  ] as const)('maps the deprecated %s to `%s`', (code, baseType, canonical) => {
    expect(canonicalizeZodConstraintName(chained(code), baseType)).toBe(canonical);
  });

  it('canonicalizes every chained string format to its top-level factory', () => {
    for (const { sourceMethodName, replacementMethodName } of ZOD_STRING_FORMAT_METHODS) {
      expect(
        canonicalizeZodConstraintName(chained(`z.string().${sourceMethodName}()`), 'string'),
      ).toBe(replacementMethodName);
    }
  });

  it.each([
    ['z.minLength(1)', 'string', 'minLength'],
    ['z.minimum(1)', 'number', 'gte'],
    ['z.maximum(1)', 'number', 'lte'],
    ['z.iso.datetime()', 'string', 'iso.datetime'],
    ["z.iso['datetime']()", 'string', 'iso.datetime'],
  ] as const)('resolves the check %s to `%s`', (check, baseType, canonical) => {
    expect(canonicalizeZodConstraintName(checkArgument(check), baseType)).toBe(canonical);
  });

  it('returns null for a check it does not model', () => {
    expect(canonicalizeZodConstraintName(chained('z.string().brand()'), 'string')).toBeNull();
    // A base type with no chained bounds.
    expect(canonicalizeZodConstraintName(chained('z.string().min(1)'), 'boolean')).toBeNull();
  });
});

describe(getZodCheckDescriptor, () => {
  it('describes bounds with their domain and exclusivity', () => {
    expect(getZodCheckDescriptor('minLength')?.bound).toStrictEqual({
      kind: 'lower',
      domain: 'length',
    });
    expect(getZodCheckDescriptor('gt')?.bound).toStrictEqual({
      kind: 'lower',
      domain: 'value',
      exclusive: true,
    });
    expect(getZodCheckDescriptor('positive')?.bound?.fixedValue).toBe(0);
  });

  it('returns null for names the vocabulary does not model', () => {
    expect(getZodCheckDescriptor('brand')).toBeNull();
    expect(getZodCheckDescriptor(null)).toBeNull();
  });

  it('describes every canonical string format as a string format check', () => {
    for (const name of ZOD_STRING_FORMAT_NAMES) {
      expect(getZodCheckDescriptor(name)).toStrictEqual({ appliesTo: ['string'], format: true });
    }
  });
});

describe('vocabulary tables are frozen', () => {
  it.each([
    ['ZOD_MUTATING_CHECK_NAMES', ZOD_MUTATING_CHECK_NAMES],
    ['ZOD_NON_SCHEMA_PRODUCING_METHODS', ZOD_NON_SCHEMA_PRODUCING_METHODS],
    ['ZOD_OBJECT_METHODS', ZOD_OBJECT_METHODS],
    ['ZOD_RECORD_FACTORY_NAMES', ZOD_RECORD_FACTORY_NAMES],
    ['ZOD_STRING_FORMAT_NAMES', ZOD_STRING_FORMAT_NAMES],
    ['ZOD_STRING_FORMAT_METHODS', ZOD_STRING_FORMAT_METHODS],
    ['ZOD_TYPE_CHANGING_METHODS', ZOD_TYPE_CHANGING_METHODS],
  ])('%s cannot be mutated at runtime', (_name, table) => {
    expect(Object.isFrozen(table)).toBe(true);
    expect(() => (table as Array<unknown>).push('injected')).toThrow(TypeError);
  });
});

describe(isZodChainedCheckName, () => {
  it.each([
    ['min', true],
    ['size', true],
    ['email', true],
    ['regex', true],
    ['optional', false],
    ['meta', false],
  ])('%s', (name, expected) => {
    expect(isZodChainedCheckName(name)).toBe(expected);
  });
});
