import type { ZodExportName, ZodIsoMemberName } from '@eslint-zod/zod-api';

import { ZOD_OBJECT_METHODS } from './zod-object-methods.js';
import { ZOD_STRING_FORMAT_NAMES } from './zod-string-format-names.js';

/**
 * Category of values a schema factory parses to.
 * Used by rules that reason about which checks apply to a schema (e.g. `no-conflicting-checks`).
 */
export type ZodSchemaBaseType =
  | 'string'
  | 'number'
  | 'bigint'
  | 'boolean'
  | 'date'
  | 'array'
  | 'object'
  | 'set'
  | 'map'
  | 'literal'
  | 'any'
  | 'unknown'
  | 'never';

const FACTORIES: ReadonlyArray<
  readonly [ZodSchemaBaseType, ReadonlyArray<ZodExportName | ZodIsoMemberName>]
> = [
  ['string', ['string', ...ZOD_STRING_FORMAT_NAMES]],
  ['number', ['number', 'int', 'int32', 'uint32', 'float32', 'float64']],
  ['bigint', ['bigint', 'int64', 'uint64']],
  // `stringbool` parses a string, but checks run against its boolean output.
  ['boolean', ['boolean', 'stringbool']],
  ['date', ['date']],
  ['array', ['array']],
  ['object', ZOD_OBJECT_METHODS],
  ['set', ['set']],
  ['map', ['map']],
  ['literal', ['literal']],
  ['any', ['any']],
  ['unknown', ['unknown']],
  ['never', ['never']],
];

const BASE_TYPES = new Map<string, ZodSchemaBaseType>(
  FACTORIES.flatMap(([baseType, names]) => names.map((name) => [name, baseType] as const)),
);

/** Every name {@link getZodSchemaBaseType} maps. */
export const ZOD_BASE_TYPE_NAMES = Object.freeze([...BASE_TYPES.keys()]);

/**
 * Maps a schema factory name (a `ZodSchema`'s `factory`) to its base type category,
 * or `null` for factories the caller should not reason about (`union`, `custom`, wrappers, …).
 * `coerce.number` builds the same schema as `number`.
 */
export function getZodSchemaBaseType(factory: string): ZodSchemaBaseType | null {
  return BASE_TYPES.get(factory.replace(/^coerce\./u, '')) ?? null;
}
