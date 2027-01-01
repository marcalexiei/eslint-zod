import { describe, expect, it } from 'vitest';

import { isZodNonSchemaHelperName } from './zod-non-schema-helper-names.js';

describe(isZodNonSchemaHelperName, () => {
  it.each([
    'toJSONSchema',
    'registry',
    'config',
    'prettifyError',
    'parse',
    'safeParse',
    '_safeParse',
    // members of a namespace without factories
    'core._safeParse',
    'locales.en',
    'globalRegistry.add',
  ])('recognizes z.%s()', (name) => {
    expect(isZodNonSchemaHelperName(name)).toBe(true);
  });

  it.each([
    // factories
    'string',
    'object',
    'codec',
    'iso.date',
    // a standalone check is not a factory, but it is still part of a schema expression
    'minLength',
    '_minLength',
    'refine',
  ])('leaves z.%s() alone', (name) => {
    expect(isZodNonSchemaHelperName(name)).toBe(false);
  });
});
