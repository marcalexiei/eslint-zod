import type { ZodMethodName, ZodMiniMethodName } from '@eslint-zod/zod-api';
import type { TSESTree } from '@typescript-eslint/types';
import { AST_NODE_TYPES } from '@typescript-eslint/types';

import { findVariable } from './find-variable.js';
import { getBindingInitializer, skipTypeAssertions } from './get-binding-initializer.js';
import { getStaticPropertyName } from './get-static-property-name.js';
import type { SourceCode } from './rule-types.js';
import { isZodMetadataWritingMethod } from './zod-metadata.js';

/**
 * Methods taken as proof that their receiver is a schema.
 * String formats are left out: `ids.uuid()` is more likely a generator.
 */
const SCHEMA_METHODS: ReadonlySet<string> = new Set<ZodMethodName | ZodMiniMethodName>([
  // wrappers
  'optional',
  'exactOptional',
  'nonoptional',
  'nullable',
  'nullish',
  'default',
  'prefault',
  'catch',
  'readonly',
  'brand',
  'unwrap',
  'removeDefault',
  'removeCatch',

  // composition
  'array',
  'and',
  'or',
  'pipe',
  'transform',
  'refine',
  'superRefine',
  'overwrite',
  'check',
  'with',
  'clone',

  // objects and enums
  'extend',
  'safeExtend',
  'merge',
  'pick',
  'omit',
  'partial',
  'deepPartial',
  'required',
  'keyof',
  'catchall',
  'strict',
  'strip',
  'loose',
  'passthrough',
  'exclude',
  'extract',

  // checks
  'min',
  'max',
  'length',
  'size',
  'nonempty',
  'gt',
  'gte',
  'lt',
  'lte',
  'positive',
  'negative',
  'nonnegative',
  'nonpositive',
  'multipleOf',
  'int',
  'regex',
  'trim',
  'toLowerCase',
  'toUpperCase',
]);

/**
 * The calls that build `node` from an import, when each one is a schema method:
 * `imported.optional()`, `schemas.user.shape.id.nullable()`, or the same through a local variable.
 * `null` for anything else, a call to the import itself (`makeSchema().optional()`) included.
 */
export function getImportedSchemaCalls(
  sourceCode: Readonly<SourceCode>,
  node: TSESTree.CallExpression,
): { calls: Array<TSESTree.CallExpression>; root: TSESTree.Identifier } | null {
  const calls: Array<TSESTree.CallExpression> = [];
  const seen = new Set<TSESTree.Node>();
  let current: TSESTree.Node | null = node;
  let isReceiver = false;

  while (current && !seen.has(current)) {
    seen.add(current);
    current = skipTypeAssertions(current);

    if (current.type === AST_NODE_TYPES.CallExpression) {
      const { callee }: TSESTree.CallExpression = current;
      const name = callee.type === AST_NODE_TYPES.MemberExpression && getStaticPropertyName(callee);
      if (!name || !(SCHEMA_METHODS.has(name) || isZodMetadataWritingMethod(name))) {
        return null;
      }
      calls.unshift(current);
      current = callee.object;
      isReceiver = true;
    } else if (current.type === AST_NODE_TYPES.MemberExpression) {
      if (getStaticPropertyName(current) === null) {
        return null;
      }
      current = current.object;
      isReceiver = false;
    } else if (current.type === AST_NODE_TYPES.Identifier) {
      const variable = findVariable(sourceCode.getScope(current), current.name);
      const definition = variable?.defs[0];
      if (definition?.type === 'ImportBinding') {
        // A module namespace is not a schema, so `helpers.optional()` calls one of its exports.
        return isReceiver && definition.node.type === AST_NODE_TYPES.ImportNamespaceSpecifier
          ? null
          : { calls, root: current };
      }
      current = getBindingInitializer(variable);
    } else {
      return null;
    }
  }
  return null;
}
