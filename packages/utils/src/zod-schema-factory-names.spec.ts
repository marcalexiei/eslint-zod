import { describe, expect, it } from 'vitest';

import { isZodSchemaFactoryName } from './zod-schema-factory-names.js';

describe(isZodSchemaFactoryName, () => {
  it.each([
    'string',
    'email',
    'object',
    'union',
    'optional',
    'codec',
    'symbol',
    'exactOptional',
    'looseRecord',
    'preprocess',
    'stringFormat',
    'keyof',
    'xor',
    // `zod/mini` object transformers
    'pick',
    'partial',
    // members of a factory namespace
    'iso.datetime',
    'coerce.number',
    'late.object',
    // spelled with an underscore, mostly in `zod/v4/core`
    '_default',
    '_string',
    '_discriminatedUnion',
    '_isoDateTime',
    '_coercedNumber',
  ])('recognizes %s', (name) => {
    expect(isZodSchemaFactoryName(name)).toBe(true);
  });

  it.each([
    // checks, not schemas
    'minLength',
    '_minLength',
    '_refine',
    'refine',
    'check',
    'meta',
    'describe',
    // namespaces, never called themselves
    'iso',
    'coerce',
    // not zod
    'toJSONSchema',
    'locales.en',
    'safeParse',
    '_safeParse',
    'isValidJWT',
    'notAZodExport',
  ])('rejects %s', (name) => {
    expect(isZodSchemaFactoryName(name)).toBe(false);
  });
});
