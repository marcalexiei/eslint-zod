import type { ZodExportName, ZodMethodName } from '@eslint-zod/zod-api';
import type { TSESTree } from '@typescript-eslint/types';
import { AST_NODE_TYPES } from '@typescript-eslint/types';

import {
  followIdentifierValue,
  getIdentifierValue,
  isTypeAssertion,
  skipTypeAssertions,
} from './get-binding-initializer.js';
import { getStaticPropertyName } from './get-static-property-name.js';
import type { SourceCode } from './rule-types.js';
import type { ZodSchemaImportTracker } from './track-zod-schema-imports.js';
import { ZOD_OBJECT_METHODS } from './zod-object-methods.js';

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
  'success',
  'transform',
  'undefined',
  'unknown',
  'void',
]);

/**
 * Exports whose schema takes `undefined` when one of their arguments does.
 * The output of a codec or pipe counts too: a tuple also lets items with an optional output be left out.
 */
const FORWARDING_EXPORTS: ReadonlySet<string> = new Set<ZodExportName>([
  'codec',
  'intersection',
  'lazy',
  'literal',
  'nonoptional',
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

/** Methods that combine the schema they are called on with their argument. */
const COMBINING_METHODS: ReadonlySet<string> = new Set<ZodMethodName>(['and', 'or', 'pipe']);

interface Context {
  tracker: Pick<ZodSchemaImportTracker, 'resolveZodExport'>;
  sourceCode: Readonly<SourceCode>;
}

/** `true` when a node takes `undefined` by itself, otherwise the nodes that decide it. */
type Verdict = true | ReadonlyArray<TSESTree.Node | null>;

const REJECTS: Verdict = [];

function isUndefined(node: TSESTree.Node): boolean {
  return node.type === AST_NODE_TYPES.Identifier && node.name === 'undefined';
}

function judgeFactoryCall(name: string, args: Array<TSESTree.CallExpressionArgument>): Verdict {
  if (ACCEPTING_EXPORTS.has(name)) {
    return true;
  }
  if (name === ('custom' satisfies ZodExportName)) {
    // Without a callback, `z.custom()` takes anything.
    return args.length === 0 || isUndefined(args[0]) || REJECTS;
  }
  return FORWARDING_EXPORTS.has(name) ? args : REJECTS;
}

function judgeCall(
  { callee, arguments: args }: TSESTree.CallExpression,
  { tracker }: Context,
): Verdict {
  const factory = tracker.resolveZodExport(callee);
  if (factory) {
    return judgeFactoryCall(factory.name, args);
  }
  if (callee.type !== AST_NODE_TYPES.MemberExpression) {
    return REJECTS;
  }
  const method = getStaticPropertyName(callee);
  if (method === null || method === ('array' satisfies ZodMethodName)) {
    return REJECTS;
  }
  if (tracker.resolveZodExport(callee.object)?.name === ('coerce' satisfies ZodExportName)) {
    return ACCEPTING_COERCIONS.has(method) || REJECTS;
  }
  if (ACCEPTING_METHODS.has(method)) {
    return true;
  }
  return COMBINING_METHODS.has(method) ? [callee.object, ...args] : [callee.object];
}

/** The object literal `node` holds, or the one behind the `.shape` of a `z.object()`. */
function getObjectLiteral(
  node: TSESTree.Expression,
  { tracker, sourceCode }: Context,
): TSESTree.ObjectExpression | null {
  const follow = (it: TSESTree.Expression): TSESTree.Expression | null =>
    followIdentifierValue(sourceCode, skipTypeAssertions(it));

  let value = follow(node);
  if (value?.type === AST_NODE_TYPES.MemberExpression && getStaticPropertyName(value) === 'shape') {
    const schema = follow(value.object);
    if (schema?.type !== AST_NODE_TYPES.CallExpression) {
      return null;
    }
    const factory = tracker.resolveZodExport(schema.callee)?.name;
    const shape = schema.arguments.at(0);
    value =
      shape &&
      shape.type !== AST_NODE_TYPES.SpreadElement &&
      ZOD_OBJECT_METHODS.some((it) => it === factory)
        ? follow(shape)
        : null;
  }
  return value?.type === AST_NODE_TYPES.ObjectExpression ? value : null;
}

function getMemberValue(member: TSESTree.MemberExpression, context: Context): TSESTree.Node | null {
  const name = getStaticPropertyName(member);
  const property = getObjectLiteral(member.object, context)
    ?.properties.filter((it) => it.type === AST_NODE_TYPES.Property)
    .findLast((it) => getStaticPropertyName(it) === name);
  return name !== null && property ? property.value : null;
}

function judge(node: TSESTree.Node, context: Context): Verdict {
  switch (node.type) {
    case AST_NODE_TYPES.Identifier:
      return isUndefined(node) || [getIdentifierValue(context.sourceCode, node)];
    case AST_NODE_TYPES.CallExpression:
      return judgeCall(node, context);
    case AST_NODE_TYPES.MemberExpression:
      return [getMemberValue(node, context)];
    case AST_NODE_TYPES.ArrayExpression:
      return node.elements;
    case AST_NODE_TYPES.SpreadElement:
      return [node.argument];
    case AST_NODE_TYPES.ConditionalExpression:
      return [node.consequent, node.alternate];
    case AST_NODE_TYPES.LogicalExpression:
      return [node.left, node.right];
    case AST_NODE_TYPES.ArrowFunctionExpression:
    case AST_NODE_TYPES.FunctionExpression:
      return [node.body];
    case AST_NODE_TYPES.BlockStatement:
      return node.body;
    case AST_NODE_TYPES.IfStatement:
      return [node.consequent, node.alternate];
    case AST_NODE_TYPES.ReturnStatement:
      return [node.argument];
    default:
      return isTypeAssertion(node) ? [node.expression] : REJECTS;
  }
}

/**
 * Whether a schema may take `undefined`, as far as the file shows:
 * a schema imported from another file, or built by a helper, counts as one that does not.
 */
export function mayAcceptUndefined(schema: TSESTree.Node, context: Context): boolean {
  // Iterating a set also visits what is added on the way, each node once, so recursive schemas end.
  const reached = new Set<TSESTree.Node | null>([schema]);
  for (const node of reached) {
    const verdict = node ? judge(node, context) : REJECTS;
    if (verdict === true) {
      return true;
    }
    for (const it of verdict) {
      reached.add(it);
    }
  }
  return false;
}
