import type { ZodExportName } from '@eslint-zod/zod-api';

import type { ZodSchemaBaseType } from './get-zod-schema-base-type.js';
import { ZOD_BASE_TYPE_NAMES, getZodSchemaBaseType } from './get-zod-schema-base-type.js';

/** Base types whose values are primitives, so freezing them is a no-op. */
const IMMUTABLE_BASE_TYPES: ReadonlySet<ZodSchemaBaseType | null> = new Set<ZodSchemaBaseType>([
  'string',
  'number',
  'bigint',
  'boolean',
  'literal',
]);

/** Scalar factories {@link getZodSchemaBaseType} does not map. */
const UNMAPPED_SCALAR_FACTORY_NAMES: ReadonlyArray<ZodExportName> = [
  'enum',
  'nan',
  'nativeEnum',
  'null',
  'symbol',
  'templateLiteral',
  'undefined',
  'void',
];

/**
 * Zod schema factories whose parsed output is already immutable, so wrapping
 * them in `readonly` has no effect on the inferred type (and no runtime
 * effect: freezing a primitive is a no-op).
 *
 * Derived from the base types, so the string formats and numeric sub-types
 * cannot drift from them. Container factories are intentionally absent.
 */
export const ZOD_IMMUTABLE_SCHEMA_TYPES: ReadonlyArray<string> = Object.freeze([
  ...ZOD_BASE_TYPE_NAMES.filter((name) => IMMUTABLE_BASE_TYPES.has(getZodSchemaBaseType(name))),
  ...UNMAPPED_SCALAR_FACTORY_NAMES,
]);
