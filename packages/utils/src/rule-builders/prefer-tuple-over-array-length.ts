import type { ZodExportName, ZodMethodName } from '@eslint-zod/zod-api';
import type { TSESTree } from '@typescript-eslint/types';
import { AST_NODE_TYPES } from '@typescript-eslint/types';

import { buildZodConstraintsRemoveFix } from '../build-zod-constraints-remove-fix.js';
import { findVariable } from '../find-variable.js';
import { followArgumentValue } from '../get-binding-initializer.js';
import { getStaticPropertyName } from '../get-static-property-name.js';
import { mayRewriteZodValueBetween } from '../has-opaque-zod-check.js';
import { isFunctionNode } from '../is-function-node.js';
import { mayAcceptUndefined } from '../may-accept-undefined.js';
import { readIntegerLiteralValue } from '../read-integer-literal-value.js';
import { readsZodSchemaKind } from '../reads-zod-schema-kind.js';
import type { RuleContext, RuleListener, SourceCode } from '../rule-types.js';
import {
  canonicalizeZodConstraintName,
  getZodCheckDescriptor,
  isZodChainedCheckName,
} from '../zod-check-vocabulary.js';
import type { ZodFile } from '../zod-file.js';
import type { ZodImportScope } from '../zod-import-scope.js';
import {
  METADATA_DROPPING_METHODS,
  isZodMetadataWritingMethod,
  mayWriteZodMetadataId,
} from '../zod-metadata.js';
import { ZOD_MUTATING_CHECK_NAMES } from '../zod-mutating-check-names.js';
import { isZodCheckMethodName } from '../zod-schema.js';
import { ZOD_TYPE_CHANGING_METHODS } from '../zod-type-changing-methods.js';

/** The fix repeats the element schema once per item, so a large count is left to the author. */
const MAX_FIXABLE_LENGTH = 10;

type MessageIds = 'preferTuple';

interface RepeatState {
  file: Pick<ZodFile, 'resolveExport' | 'resolveSchema'>;
  sourceCode: Readonly<SourceCode>;
  /** Verdicts on nodes every copy shares, so one used twice is walked once. */
  settled: Map<TSESTree.Node, boolean>;
}

/** Schema methods trusted on a receiver that cannot be resolved, such as an imported schema. */
const RECEIVER_METHODS: ReadonlySet<string> = new Set([
  ...METADATA_DROPPING_METHODS,
  ...ZOD_MUTATING_CHECK_NAMES,
  ...ZOD_TYPE_CHANGING_METHODS,
  ...(['brand', 'refine', 'superRefine'] satisfies Array<ZodMethodName>),
]);

/** zod/mini exports that copy the checks of the argument at this index, so they run again on each copy. */
const CHECK_COPYING_EXPORTS: ReadonlyMap<string, number> = new Map<ZodExportName, number>([
  ['catchall', 0],
  ['extend', 0],
  ['merge', 1],
  ['required', 0],
  ['safeExtend', 0],
]);

/** Builtins that build a plain value, never a schema. */
const GLOBAL_CALLS: ReadonlySet<string> = new Set([
  'Object.entries',
  'Object.keys',
  'Object.values',
  'RegExp',
]);
const GLOBAL_CONSTRUCTORS: ReadonlySet<string> = new Set(['Date', 'RegExp']);

function isNode(value: unknown): value is TSESTree.Node {
  return (
    typeof value === 'object' && value !== null && typeof Reflect.get(value, 'type') === 'string'
  );
}

function isUnshadowedGlobal(
  identifier: TSESTree.Identifier,
  sourceCode: Readonly<SourceCode>,
): boolean {
  const variable = findVariable(sourceCode.getScope(identifier), identifier.name);
  return variable === null || variable.defs.length === 0;
}

/** Whether a callee names one of `names` (`RegExp`, `Object.values`), as an unshadowed global. */
function isGlobalBuiltin(
  callee: TSESTree.Expression,
  names: ReadonlySet<string>,
  sourceCode: Readonly<SourceCode>,
): boolean {
  return callee.type === AST_NODE_TYPES.Identifier
    ? names.has(callee.name) && isUnshadowedGlobal(callee, sourceCode)
    : callee.type === AST_NODE_TYPES.MemberExpression &&
        callee.object.type === AST_NODE_TYPES.Identifier &&
        names.has(`${callee.object.name}.${getStaticPropertyName(callee) ?? ''}`) &&
        isUnshadowedGlobal(callee.object, sourceCode);
}

/** The zod export or schema method a call names, `null` for any other call. */
function getZodCallName(call: TSESTree.CallExpression, { file }: RepeatState): string | null {
  const { callee } = call;
  if (callee.type === AST_NODE_TYPES.Identifier) {
    return file.resolveExport(callee)?.name ?? null;
  }
  const name =
    callee.type === AST_NODE_TYPES.MemberExpression ? getStaticPropertyName(callee) : null;
  return name !== null &&
    (RECEIVER_METHODS.has(name) ||
      isZodChainedCheckName(name) ||
      isZodCheckMethodName(name) ||
      isZodMetadataWritingMethod(name) ||
      file.resolveExport(callee) !== null ||
      file.resolveSchema(call) !== null)
    ? name
    : null;
}

/** Whether a node every copy shares passes `walk`, settled once per fix. */
function isSharedNodeRepeatable(
  node: TSESTree.Node,
  state: RepeatState,
  walk: (node: TSESTree.Node) => boolean,
): boolean {
  const settled = state.settled.get(node);
  if (settled !== undefined) {
    return settled;
  }
  // A node reached again while it is walked is a recursive getter.
  state.settled.set(node, false);
  const result = walk(node);
  state.settled.set(node, result);
  return result;
}

/**
 * Whether copies of an expression build schemas that convert like a single one.
 * False when a copy may register a metadata `id` again, which `z.toJSONSchema()` rejects,
 * or calls code the rule cannot see.
 */
// eslint-disable-next-line complexity -- predates the size limits
function isRepeatable(node: TSESTree.Node, state: RepeatState): boolean {
  switch (node.type) {
    case AST_NODE_TYPES.CallExpression: {
      if (isGlobalBuiltin(node.callee, GLOBAL_CALLS, state.sourceCode)) {
        return node.arguments.every((it) => isRepeatable(it, state));
      }
      const name = getZodCallName(node, state);
      // `.apply()` hands the schema to a function.
      if (
        name === null ||
        name === ('apply' satisfies ZodMethodName) ||
        mayWriteZodMetadataId({ name, node })
      ) {
        return false;
      }
      if (
        node.callee.type === AST_NODE_TYPES.MemberExpression &&
        !isRepeatable(node.callee.object, state)
      ) {
        return false;
      }
      const walk = (it: TSESTree.Node): boolean => isRepeatable(it, state);
      // `z.lazy()` calls its getter once per copy.
      if (name === ('lazy' satisfies ZodExportName)) {
        return node.arguments.every((argument) => {
          const getter = followArgumentValue(state.sourceCode, argument);
          return (
            getter !== null &&
            isFunctionNode(getter) &&
            isSharedNodeRepeatable(getter.body, state, walk)
          );
        });
      }
      const checks = isZodCheckMethodName(name);
      const copiedIndex = CHECK_COPYING_EXPORTS.get(name);
      return node.arguments.every((argument, index) => {
        if (checks || (index === copiedIndex && state.file.resolveExport(node.callee) !== null)) {
          const value = followArgumentValue(state.sourceCode, argument);
          return (
            value !== null &&
            (isFunctionNode(value) ||
              (value.type === AST_NODE_TYPES.CallExpression &&
                isSharedNodeRepeatable(value, state, walk)))
          );
        }
        return isRepeatable(argument, state);
      });
    }
    case AST_NODE_TYPES.NewExpression:
      // Without arguments, `new Date()` reads the clock.
      return (
        node.arguments.length > 0 &&
        isGlobalBuiltin(node.callee, GLOBAL_CONSTRUCTORS, state.sourceCode) &&
        node.arguments.every((it) => isRepeatable(it, state))
      );
    case AST_NODE_TYPES.ArrowFunctionExpression:
    case AST_NODE_TYPES.FunctionExpression:
      // A callback runs when parsing, not when the schema is built.
      return true;
    case AST_NODE_TYPES.Property:
      // A getter runs once per copy (`get child() { … }`).
      if (node.kind === 'get') {
        return isRepeatable(node.value.body, state);
      }
      break;
    case AST_NODE_TYPES.UnaryExpression:
      if (node.operator === 'delete') {
        return false;
      }
      break;
    case AST_NODE_TYPES.AssignmentExpression:
    case AST_NODE_TYPES.AwaitExpression:
    case AST_NODE_TYPES.ClassExpression:
    case AST_NODE_TYPES.ImportExpression:
    case AST_NODE_TYPES.TaggedTemplateExpression:
    case AST_NODE_TYPES.UpdateExpression:
    case AST_NODE_TYPES.YieldExpression:
      return false;
    default:
      break;
  }
  for (const [key, value] of Object.entries(node) as Array<[string, unknown]>) {
    // `parent` leads out of the expression.
    if (key !== 'parent') {
      for (const child of Array.isArray(value) ? value : [value]) {
        if (isNode(child) && !isRepeatable(child, state)) {
          return false;
        }
      }
    }
  }
  return true;
}

/**
 * Builds the `create` function for the `prefer-tuple-over-array-length` rule.
 *
 * Detection is API-style agnostic:
 * length constraints are read from `ZodSchema#constraints`,
 * so chained methods (`.length()` / `.min()` / `.max()`, `zod`)
 * and standalone checks passed to `.check(...)` (`z.length()` / `z.minLength()` / `z.maxLength()`, `zod/mini`)
 * are recognized by the same logic, whichever style the plugin's API uses.
 */
export function buildPreferTupleOverArrayLengthCreate(
  scope: ZodImportScope,
): (context: Readonly<RuleContext<MessageIds>>) => RuleListener {
  return function create(context) {
    const file = scope.read(context);

    return file.visitSchemas({
      factory: 'array',
      onSchema(schema): void {
        const { node, factoryCall, typeEnd } = schema;
        // `z.array(x).array().min(2)`: past a type-changing method the checks bound another schema.
        const constraints = schema.constraints.filter((it) => it.callIndex < typeEnd);

        const bounds = constraints.flatMap((constraint) => {
          const canonical = canonicalizeZodConstraintName(constraint, 'array');
          const bound = getZodCheckDescriptor(canonical)?.bound;
          const count = readIntegerLiteralValue(constraint.node.arguments.at(0) ?? null);
          // `nonempty` has a fixed value, and on its own is left alone.
          return bound?.domain === 'length' && bound.fixedValue === undefined
            ? [{ kind: bound.kind, constraint, count }]
            : [];
        });

        if (bounds.length === 0) {
          return;
        }

        const [{ kind, count }] = bounds;
        const min = bounds.find((it) => it.kind === 'lower');
        const max = bounds.find((it) => it.kind === 'upper');
        const isEqualPair = bounds.length === 2 && min !== undefined && min.count === max?.count;
        // `min(n)` alone is a rest tuple, `length(n)` or an equal pair a fixed one; the rest is report-only.
        const hasRest = bounds.length === 1 && kind === 'lower';
        const hasTupleForm =
          (bounds.length === 1 ? kind !== 'upper' : isEqualPair) &&
          // A tuple has no `.nonempty()`.
          !constraints.some((it) => it.name === 'nonempty');
        const removable = bounds.map((it) => it.constraint);

        context.report({
          node,
          messageId: 'preferTuple',
          fix(fixer) {
            // What follows may not exist on the tuple the fix builds.
            if (readsZodSchemaKind(context.sourceCode, factoryCall.node)) {
              return null;
            }

            if (!hasTupleForm) {
              return null;
            }

            if (count === null || count > MAX_FIXABLE_LENGTH) {
              return null;
            }

            // A second argument is a custom error, which a tuple has no place for.
            if (removable.some((it) => it.node.arguments.length > 1)) {
              return null;
            }

            // The tuple checks its length first: a check that rewrites the array before the bound
            // (`.overwrite(dedupe).min(2)`) would then run after it.
            if (removable.some((it) => mayRewriteZodValueBetween(schema, null, it))) {
              return null;
            }

            // Bail on named imports (e.g. `array(...)`):
            // rewriting to `tuple(...)` would require a `tuple` import we cannot safely add.
            if (!factoryCall.member) {
              return null;
            }

            // Need exactly one argument (the element schema) to build the tuple.
            if (factoryCall.node.arguments.length !== 1) {
              return null;
            }

            const [element] = factoryCall.node.arguments;
            if (element.type === AST_NODE_TYPES.SpreadElement) {
              return null;
            }

            // A tuple lets trailing items be left out when their schema takes `undefined`.
            if (
              count > 0 &&
              mayAcceptUndefined(element, { file, sourceCode: context.sourceCode })
            ) {
              return null;
            }

            const removeFixes = buildZodConstraintsRemoveFix({
              fixer,
              constraints: removable,
              sourceCode: context.sourceCode,
            });
            if (removeFixes === null) {
              return null;
            }

            // The tuple evaluates the element once per copy instead of once.
            const copies = hasRest ? count + 1 : count;
            if (
              copies !== 1 &&
              !isRepeatable(element, {
                file,
                sourceCode: context.sourceCode,
                settled: new Map(),
              })
            ) {
              return null;
            }

            const elementText = context.sourceCode.getText(element);
            const items = Array.from({ length: count }, () => elementText).join(', ');
            // `min(n)` → a rest tuple `z.tuple([el × n], el)` (at least n items);
            // `length(n)` → a fixed tuple `z.tuple([el × n])`.
            const tupleArguments = hasRest ? `[${items}], ${elementText}` : `[${items}]`;

            return [
              fixer.replaceText(factoryCall.member.property, 'tuple'),
              fixer.replaceText(element, tupleArguments),
              ...removeFixes,
            ];
          },
        });
      },
    });
  };
}
