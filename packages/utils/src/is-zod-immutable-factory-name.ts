import type { ZodExportName } from '@eslint-zod/zod-api';

import type { ZodSchemaBaseType } from './get-zod-schema-base-type.js';
import { getZodSchemaBaseType } from './get-zod-schema-base-type.js';

/** Base types whose values are primitives, so freezing them is a no-op. */
const IMMUTABLE_BASE_TYPES: ReadonlySet<ZodSchemaBaseType | null> = new Set<ZodSchemaBaseType>([
  'string',
  'number',
  'bigint',
  'boolean',
  'literal',
]);

/** Scalar factories {@link getZodSchemaBaseType} does not map. */
const UNMAPPED_SCALAR_FACTORY_NAMES: ReadonlySet<string> = new Set<ZodExportName>([
  'enum',
  'nan',
  'nativeEnum',
  'null',
  'symbol',
  'templateLiteral',
  'undefined',
  'void',
]);

/** Whether a factory's parsed output is already immutable, so `readonly` has no effect on it. */
export function isZodImmutableFactoryName(factory: string): boolean {
  return (
    IMMUTABLE_BASE_TYPES.has(getZodSchemaBaseType(factory)) ||
    UNMAPPED_SCALAR_FACTORY_NAMES.has(factory)
  );
}
