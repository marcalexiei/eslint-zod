import type { ZodMethodName } from '@eslint-zod/zod-api';
import type { TSESTree } from '@typescript-eslint/types';
import { AST_NODE_TYPES } from '@typescript-eslint/types';

import type { ZodSchemaConstraint } from './collect-zod-schema-constraints.js';
import { skipTypeAssertions } from './get-binding-initializer.js';
import { getStaticPropertyName } from './get-static-property-name.js';
import { getOpaqueCheckChainIndexes } from './has-opaque-zod-check.js';
import { ZOD_TYPE_CHANGING_METHODS } from './zod-type-changing-methods.js';

/** Methods building a new schema that does not inherit the metadata. */
export const METADATA_DROPPING_METHODS: ReadonlySet<string> = new Set<ZodMethodName>([
  'catch',
  'catchall',
  'default',
  'exactOptional',
  'exactPartial',
  'exclude',
  'extend',
  'extract',
  'loose',
  'merge',
  'nonoptional',
  'nullable',
  'nullish',
  'omit',
  'optional',
  'partial',
  'passthrough',
  'pick',
  'prefault',
  'readonly',
  'required',
  'rest',
  'safeExtend',
  'strict',
  'strip',
]);

// `.openapi()` is added by `@hono/zod-openapi` and `zod-to-openapi`.
const METADATA_WRITING_METHODS: ReadonlySet<string> = new Set([
  ...(['describe', 'meta', 'register'] satisfies Array<ZodMethodName>),
  'openapi',
]);

/** Whether a method writes metadata. */
export function isZodMetadataWritingMethod(name: string): boolean {
  return METADATA_WRITING_METHODS.has(name);
}

/**
 * The keys a metadata call writes, read from its inline object arguments.
 * `null` when they cannot be read: `.register()`, no argument, a variable, or a name (`.openapi('User')`).
 */
export function getZodMetadataKeys(
  check: Pick<ZodSchemaConstraint, 'name' | 'node'>,
): ReadonlySet<string> | null {
  if (check.name === 'describe') {
    return new Set(['description']);
  }
  if (check.name === 'register' || check.node.arguments.length === 0) {
    return null;
  }
  const keys = new Set<string>();
  for (const argument of check.node.arguments) {
    // Only an inline object: one held in a variable can gain a key later.
    const value =
      argument.type === AST_NODE_TYPES.SpreadElement ? null : skipTypeAssertions(argument);
    if (value?.type !== AST_NODE_TYPES.ObjectExpression) {
      return null;
    }
    for (const property of value.properties) {
      const key =
        property.type === AST_NODE_TYPES.Property ? getStaticPropertyName(property) : null;
      if (key === null) {
        return null;
      }
      keys.add(key);
    }
  }
  return keys;
}

/** Whether a call may replace the description. */
export function mayWriteZodDescription(check: Pick<ZodSchemaConstraint, 'name' | 'node'>): boolean {
  if (!isZodMetadataWritingMethod(check.name)) {
    return false;
  }
  // `.openapi()` returns a schema outside zod's registry, so a later `.describe()` is still read.
  if (check.name === 'openapi') {
    return true;
  }
  const keys = getZodMetadataKeys(check);
  return keys === null || keys.has('description');
}

function endsMetadata(name: string): boolean {
  return (
    METADATA_DROPPING_METHODS.has(name) ||
    (name !== 'apply' && ZOD_TYPE_CHANGING_METHODS.includes(name))
  );
}

/** Whether removing the call at `chainIndex` would bring back metadata it dropped. */
export function restoresZodMetadata(
  methods: ReadonlyArray<{ name: string; node: TSESTree.CallExpression }>,
  constraints: ReadonlyArray<ZodSchemaConstraint>,
  chainIndex: number,
): boolean {
  if (methods.slice(chainIndex + 1).some((it) => endsMetadata(it.name))) {
    return false;
  }
  const opaqueIndexes = getOpaqueCheckChainIndexes(methods, constraints);
  for (let index = chainIndex - 1; index >= 0; index -= 1) {
    const { name } = methods[index];
    if (
      name === 'apply' ||
      opaqueIndexes.includes(index) ||
      constraints.some((it) => it.chainIndex === index && METADATA_WRITING_METHODS.has(it.name))
    ) {
      return true;
    }
    if (endsMetadata(name)) {
      return false;
    }
  }
  return false;
}
