import type { ZodExportName } from '@eslint-zod/zod-api';

import { ZOD_NON_SCHEMA_PRODUCING_METHODS } from './zod-non-schema-producing-methods.js';
import { isZodSchemaFactoryName } from './zod-schema-factory-names.js';

/**
 * Top-level exports whose call gives something other than a schema or a check.
 * `zod/mini` also has the parse and error-formatting methods at the top level (`z.parse(schema, input)`).
 */
const HELPER_NAMES: ReadonlySet<string> = new Set([
  ...(['config', 'registry'] satisfies Array<ZodExportName>),
  ...ZOD_NON_SCHEMA_PRODUCING_METHODS,
]);

/**
 * Whether calling the export `name` gives something other than a schema or a check: `toJSONSchema`,
 * or a member of a namespace without factories (`locales.en`, `core.safeParse`).
 */
export function isZodNonSchemaHelperName(name: string): boolean {
  // `zod/v4/core` also has `_parse` and the like, which build a parse function.
  return (
    HELPER_NAMES.has(name.replace(/^_/u, '')) ||
    (name.includes('.') && !isZodSchemaFactoryName(name))
  );
}
