import type { ZodExportName } from '@eslint-zod/zod-api';

import { ZOD_BASE_TYPE_NAMES } from './get-zod-schema-base-type.js';

/** The factories {@link ZOD_BASE_TYPE_NAMES} does not map. */
const FACTORIES_WITHOUT_BASE_TYPE: ReadonlyArray<ZodExportName> = [
  // scalars with no base-type mapping
  'nan',
  'null',
  'symbol',
  'undefined',
  'void',

  // string formats with no chained spelling
  'currencyCode',
  'stringFormat',

  // containers
  'file',
  'looseRecord',
  'partialRecord',
  'record',
  'tuple',

  // unions, literals & enums
  'discriminatedUnion',
  'enum',
  'intersection',
  'keyof',
  'nativeEnum',
  'templateLiteral',
  'union',
  'xor',

  // wrappers
  'catch',
  'default',
  'exactOptional',
  'lazy',
  'nonoptional',
  'nullable',
  'nullish',
  'optional',
  'prefault',
  'promise',
  'readonly',
  'success',

  // pipes & transforms
  'codec',
  'invertCodec',
  'pipe',
  'preprocess',
  'transform',

  // object transformers — chained methods in `zod`, standalone in `zod/mini`
  'catchall',
  'exactPartial',
  'extend',
  'merge',
  'omit',
  'partial',
  'pick',
  'required',
  'safeExtend',

  // escape hatches
  'custom',
  'fromJSONSchema',
  'function',
  'instanceof',
  'json',
];

/**
 * Every top-level Zod export whose call evaluates to a schema, across API styles.
 * `iso` and `coerce` are absent: only their members are called.
 * Builds on {@link ZOD_BASE_TYPE_NAMES} rather than restating it.
 */
const FACTORY_NAMES: ReadonlySet<string> = new Set([
  ...ZOD_BASE_TYPE_NAMES,
  ...FACTORIES_WITHOUT_BASE_TYPE,
]);

/**
 * Whether `name` is a factory whose call evaluates to a schema: `string`, `iso.date`, `coerce.number`,
 * or with an underscore, `_default` and the `zod/v4/core` ones (`_string`, `_isoDate`).
 */
export function isZodSchemaFactoryName(name: string): boolean {
  return (
    FACTORY_NAMES.has(name.replace(/^_/u, '')) ||
    // `z.late.object()` is `zod/v3` only.
    /^(?:(?:iso|coerce|late)\.|_(?:iso|coerced)[A-Z])/u.test(name)
  );
}
