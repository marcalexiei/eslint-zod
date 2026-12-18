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

/** The keys of an inline object argument, `null` when they cannot be read. */
function getObjectArgumentKeys(argument: TSESTree.CallExpressionArgument): Set<string> | null {
  // Only an inline object: one held in a variable can gain a key later.
  const value =
    argument.type === AST_NODE_TYPES.SpreadElement ? null : skipTypeAssertions(argument);
  if (value?.type !== AST_NODE_TYPES.ObjectExpression) {
    return null;
  }
  const keys = new Set<string>();
  for (const property of value.properties) {
    const key = property.type === AST_NODE_TYPES.Property ? getStaticPropertyName(property) : null;
    if (key === null) {
      return null;
    }
    keys.add(key);
  }
  return keys;
}

/**
 * The keys a metadata call writes, read from its inline object arguments.
 * `null` when they cannot be read: no argument, a string, a registry, or a variable.
 */
export function getZodMetadataKeys(call: TSESTree.CallExpression): ReadonlySet<string> | null {
  if (call.arguments.length === 0) {
    return null;
  }
  const keys = new Set<string>();
  for (const argument of call.arguments) {
    const argumentKeys = getObjectArgumentKeys(argument);
    if (argumentKeys === null) {
      return null;
    }
    for (const key of argumentKeys) {
      keys.add(key);
    }
  }
  return keys;
}

/** The keys `.register(registry, meta?)` writes: only its second argument is metadata. */
function getRegisteredMetadataKeys(call: TSESTree.CallExpression): ReadonlySet<string> | null {
  const { arguments: args } = call;
  if (args.some((it) => it.type === AST_NODE_TYPES.SpreadElement)) {
    return null;
  }
  if (args.length < 2) {
    return new Set();
  }
  return args.length === 2 ? getObjectArgumentKeys(args[1]) : null;
}

/** Whether a call may register a metadata `id`. */
export function mayWriteZodMetadataId(check: Pick<ZodSchemaConstraint, 'name' | 'node'>): boolean {
  if (!isZodMetadataWritingMethod(check.name) || check.name === 'describe') {
    return false;
  }
  // `.openapi()` may name a component, which its generators treat like an `id`.
  if (check.name === 'openapi') {
    return true;
  }
  const keys =
    check.name === 'register'
      ? getRegisteredMetadataKeys(check.node)
      : getZodMetadataKeys(check.node);
  return keys === null || keys.has('id');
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
  const keys = getZodMetadataKeys(check.node);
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
      constraints.some((it) => it.chainIndex === index && isZodMetadataWritingMethod(it.name))
    ) {
      return true;
    }
    if (endsMetadata(name)) {
      return false;
    }
  }
  return false;
}
