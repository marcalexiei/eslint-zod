import type { ZodExportName, ZodMethodName } from '@eslint-zod/zod-api';
import type { TSESTree } from '@typescript-eslint/types';
import { AST_NODE_TYPES } from '@typescript-eslint/types';

import { followIdentifierValue, skipTypeAssertions } from './get-binding-initializer.js';
import { getStaticPropertyName } from './get-static-property-name.js';
import type { SourceCode } from './rule-types.js';
import type { ZodSchemaImportTracker } from './track-zod-schema-imports.js';

/** Exports whose schema takes `undefined` whatever their arguments are. */
const ACCEPTING_EXPORTS: ReadonlySet<string> = new Set<ZodExportName>([
  '_default',
  'any',
  'catch',
  'exactOptional',
  'nullish',
  'optional',
  'prefault',
  'preprocess',
  'transform',
  'undefined',
  'unknown',
  'void',
]);

/** Exports whose schema takes `undefined` when the schemas they are given do. */
const FORWARDING_EXPORTS: ReadonlySet<string> = new Set<ZodExportName>([
  'intersection',
  'lazy',
  'nullable',
  'pipe',
  'readonly',
  'union',
  'xor',
]);

/** `z.coerce` factories that turn `undefined` into a valid value (`'undefined'`, `false`). */
const ACCEPTING_COERCIONS: ReadonlySet<string> = new Set<ZodExportName>(['boolean', 'string']);

const ACCEPTING_METHODS: ReadonlySet<string> = new Set<ZodMethodName>([
  'catch',
  'default',
  'exactOptional',
  'nullish',
  'optional',
  'prefault',
]);

/** Methods whose schema rejects `undefined` whatever they are called on. */
const REJECTING_METHODS: ReadonlySet<string> = new Set<ZodMethodName>(['array', 'nonoptional']);

/** Methods that combine the schema they are called on with their argument. */
const COMBINING_METHODS: ReadonlySet<string> = new Set<ZodMethodName>(['and', 'or']);

/** The value a function returns when that is all it does, `null` otherwise. */
function getReturnedValue(
  node: TSESTree.ArrowFunctionExpression | TSESTree.FunctionExpression,
): TSESTree.Expression | null {
  if (node.body.type !== AST_NODE_TYPES.BlockStatement) {
    return node.body;
  }
  const statement = node.body.body.at(0);
  return statement?.type === AST_NODE_TYPES.ReturnStatement ? statement.argument : null;
}

type Tracker = Pick<ZodSchemaImportTracker, 'resolveZodExport'>;

/** Whether a call builds a schema taking `undefined`, given `visit` for the schemas it is built from. */
function isAcceptingCall(
  { callee, arguments: args }: TSESTree.CallExpression,
  tracker: Tracker,
  visit: (node: TSESTree.Node) => boolean,
): boolean {
  const factory = tracker.resolveZodExport(callee)?.name;
  if (factory !== undefined) {
    return (
      ACCEPTING_EXPORTS.has(factory) ||
      // Without a callback, `z.custom()` takes anything.
      (factory === ('custom' satisfies ZodExportName) && args.length === 0) ||
      (FORWARDING_EXPORTS.has(factory) && args.some((it) => visit(it)))
    );
  }
  const name =
    callee.type === AST_NODE_TYPES.MemberExpression ? getStaticPropertyName(callee) : null;
  if (
    callee.type !== AST_NODE_TYPES.MemberExpression ||
    name === null ||
    REJECTING_METHODS.has(name)
  ) {
    return false;
  }
  if (tracker.resolveZodExport(callee.object)?.name === ('coerce' satisfies ZodExportName)) {
    return ACCEPTING_COERCIONS.has(name);
  }
  return (
    ACCEPTING_METHODS.has(name) ||
    visit(callee.object) ||
    (COMBINING_METHODS.has(name) && args.some((it) => visit(it)))
  );
}

/**
 * Whether a schema may take `undefined`, as far as the file shows:
 * a schema imported from another file, or built by a helper, counts as one that does not.
 */
export function mayAcceptUndefined(
  schema: TSESTree.Node,
  { tracker, sourceCode }: { tracker: Tracker; sourceCode: Readonly<SourceCode> },
): boolean {
  const seen = new Set<TSESTree.Node>();

  function visit(node: TSESTree.Node): boolean {
    const value = followIdentifierValue(
      sourceCode,
      skipTypeAssertions(node) as TSESTree.Expression,
    );
    // A schema reached again while it is visited is recursive.
    if (value === null || seen.has(value)) {
      return false;
    }
    seen.add(value);
    let result = false;
    if (value.type === AST_NODE_TYPES.ArrayExpression) {
      result = value.elements.some((it) => it !== null && visit(it));
    } else if (
      value.type === AST_NODE_TYPES.ArrowFunctionExpression ||
      value.type === AST_NODE_TYPES.FunctionExpression
    ) {
      const returned = getReturnedValue(value);
      result = returned !== null && visit(returned);
    } else if (value.type === AST_NODE_TYPES.CallExpression) {
      result = isAcceptingCall(value, tracker, visit);
    }
    seen.delete(value);
    return result;
  }

  return visit(schema);
}
