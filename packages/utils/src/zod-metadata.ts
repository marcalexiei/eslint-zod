import type { ZodMethodName } from '@eslint-zod/zod-api';
import type { TSESTree } from '@typescript-eslint/types';
import { AST_NODE_TYPES } from '@typescript-eslint/types';

import { skipTypeAssertions } from './get-binding-initializer.js';
import { getStaticPropertyName } from './get-static-property-name.js';
import { getOpaqueCheckIndexes } from './has-opaque-zod-check.js';
import type { ZodSchema, ZodSchemaConstraint } from './zod-schema.js';
import { ZOD_TYPE_CHANGING_METHODS } from './zod-type-changing-methods.js';

type MetadataCall = Pick<ZodSchemaConstraint, 'name' | 'node'>;

// `.openapi()` is added by `@hono/zod-openapi` and `zod-to-openapi`.
const METADATA_WRITING_METHODS: ReadonlySet<string> = new Set([
  ...(['describe', 'meta', 'register'] satisfies Array<ZodMethodName>),
  'openapi',
]);

/** Whether a metadata argument may write `key`: anything but an inline object may, as a variable can gain a key later. */
function mayWriteKey(argument: TSESTree.CallExpressionArgument | undefined, key: string): boolean {
  const value = argument && skipTypeAssertions(argument);
  return (
    value?.type !== AST_NODE_TYPES.ObjectExpression ||
    value.properties.some((it) => {
      const name = it.type === AST_NODE_TYPES.Property ? getStaticPropertyName(it) : null;
      return name === null || name === key;
    })
  );
}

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

function endsMetadata(name: string): boolean {
  return METADATA_DROPPING_METHODS.has(name) || ZOD_TYPE_CHANGING_METHODS.includes(name);
}

/** Whether a method writes metadata. */
export function isZodMetadataWritingMethod(name: string): boolean {
  return METADATA_WRITING_METHODS.has(name);
}

/** Whether a call may register a metadata `id`. */
export function mayWriteZodMetadataId({ name, node }: MetadataCall): boolean {
  const first = node.arguments.at(0);
  const second = node.arguments.at(1);
  switch (name) {
    // `.openapi()` may name a component, which its generators treat like an `id`.
    case 'openapi':
      return true;
    case 'meta':
      return mayWriteKey(first, 'id');
    // `.register(registry, meta?)`
    case 'register':
      return (
        first?.type === AST_NODE_TYPES.SpreadElement ||
        (second !== undefined && mayWriteKey(second, 'id'))
      );
    default:
      return false;
  }
}

/** Whether a call may replace the description. */
export function mayWriteZodDescription({ name, node }: MetadataCall): boolean {
  return (
    // `.openapi()` returns a schema outside zod's registry, so a later `.describe()` is still read.
    name === 'openapi' ||
    (isZodMetadataWritingMethod(name) && mayWriteKey(node.arguments.at(0), 'description'))
  );
}

/**
 * Whether removing the call at `index` would bring back metadata it dropped (`.meta({ title: 't' }).readonly()`).
 * Without an index, whether removing a wrapper around the schema would.
 */
export function restoresZodMetadata(
  schema: Pick<ZodSchema, 'calls' | 'constraints'>,
  index = schema.calls.length,
): boolean {
  const { calls, constraints } = schema;
  if (calls.slice(index + 1).some((it) => endsMetadata(it.name))) {
    return false;
  }
  const opaqueIndexes = getOpaqueCheckIndexes(schema);
  for (let current = index - 1; current >= 0; current -= 1) {
    const { name } = calls[current];
    if (
      opaqueIndexes.includes(current) ||
      constraints.some((it) => it.callIndex === current && isZodMetadataWritingMethod(it.name))
    ) {
      return true;
    }
    if (endsMetadata(name)) {
      return false;
    }
  }
  return false;
}
