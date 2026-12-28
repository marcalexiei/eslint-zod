import type { ZodExportName, ZodMethodName } from '@eslint-zod/zod-api';
import type { TSESTree } from '@typescript-eslint/types';
import { AST_NODE_TYPES } from '@typescript-eslint/types';

import { buildZodConstraintsRemoveFix } from '../build-zod-constraints-remove-fix.js';
import type { ZodSchemaConstraint } from '../collect-zod-schema-constraints.js';
import { isZodCheckMethodName } from '../collect-zod-schema-constraints.js';
import { findVariable } from '../find-variable.js';
import { followIdentifierValue, getArgumentValue } from '../get-binding-initializer.js';
import { getStaticPropertyName } from '../get-static-property-name.js';
import { hasOpaqueZodCheck } from '../has-opaque-zod-check.js';
import { mayAcceptUndefined } from '../may-accept-undefined.js';
import { readIntegerLiteralValue } from '../read-integer-literal-value.js';
import { readsZodSchemaKind } from '../reads-zod-schema-kind.js';
import type { RuleContext, RuleListener, SourceCode } from '../rule-types.js';
import type { ZodSchemaImportTracker } from '../track-zod-schema-imports.js';
import { canonicalizeZodConstraintName, isZodChainedCheckName } from '../zod-check-vocabulary.js';
import type { ZodImportScope } from '../zod-import-scope.js';
import {
  METADATA_DROPPING_METHODS,
  isZodMetadataWritingMethod,
  mayWriteZodMetadataId,
} from '../zod-metadata.js';
import { ZOD_MUTATING_CHECK_NAMES } from '../zod-mutating-check-names.js';
import { ZOD_TYPE_CHANGING_METHODS } from '../zod-type-changing-methods.js';

/** The fix repeats the element schema once per item, so a large count is left to the author. */
const MAX_FIXABLE_LENGTH = 10;

type MessageIds = 'preferTuple';

/** The kind of length constraint applied to a `z.array(...)` schema. */
type LengthConstraintKind = 'length' | 'min' | 'max';

/**
 * Length constraints by canonical name.
 * Both API styles reduce to these via `canonicalizeZodConstraintName`,
 * so chained methods `.length()` / `.min()` / `.max()`, `zod`)
 * and standalone checks (`z.length()` / `z.minLength()` / `z.maxLength()`, `zod/mini`)
 * are matched by the same three entries.
 */
const LENGTH_CONSTRAINT_KINDS: ReadonlyMap<string, LengthConstraintKind> = new Map<
  ZodExportName,
  LengthConstraintKind
>([
  ['length', 'length'],
  ['minLength', 'min'],
  ['maxLength', 'max'],
]);

interface LengthCandidate {
  kind: LengthConstraintKind;
  constraint: ZodSchemaConstraint;
  /** The AST node of the count argument (e.g. the `2` in `.length(2)`). */
  countArgument: TSESTree.Node | null;
}

interface RepeatState {
  tracker: Pick<ZodSchemaImportTracker, 'resolveZodExport' | 'resolveZodSchema'>;
  sourceCode: Readonly<SourceCode>;
  /** Verdicts on nodes every copy shares, so one used twice is walked once. */
  settled: Map<TSESTree.Node, boolean>;
}

/** Schema methods trusted on a receiver the tracker cannot resolve, such as an imported schema. */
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
function getZodCallName(call: TSESTree.CallExpression, { tracker }: RepeatState): string | null {
  const { callee } = call;
  if (callee.type === AST_NODE_TYPES.Identifier) {
    return tracker.resolveZodExport(callee)?.name ?? null;
  }
  const name =
    callee.type === AST_NODE_TYPES.MemberExpression ? getStaticPropertyName(callee) : null;
  return name !== null &&
    (RECEIVER_METHODS.has(name) ||
      isZodChainedCheckName(name) ||
      isZodCheckMethodName(name) ||
      isZodMetadataWritingMethod(name) ||
      tracker.resolveZodExport(callee) !== null ||
      tracker.resolveZodSchema(call) !== null)
    ? name
    : null;
}

/** The value an argument holds, followed through variables; `null` when unknown. */
function getSharedValue(
  argument: TSESTree.CallExpressionArgument,
  sourceCode: Readonly<SourceCode>,
): TSESTree.Expression | null {
  return followIdentifierValue(sourceCode, getArgumentValue(sourceCode, argument));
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

function isFunction(
  node: TSESTree.Node,
): node is TSESTree.ArrowFunctionExpression | TSESTree.FunctionExpression {
  return (
    node.type === AST_NODE_TYPES.ArrowFunctionExpression ||
    node.type === AST_NODE_TYPES.FunctionExpression
  );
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
          const getter = getSharedValue(argument, state.sourceCode);
          return (
            getter !== null &&
            isFunction(getter) &&
            isSharedNodeRepeatable(getter.body, state, walk)
          );
        });
      }
      const checks = isZodCheckMethodName(name);
      const copiedIndex = CHECK_COPYING_EXPORTS.get(name);
      return node.arguments.every((argument, index) => {
        if (
          checks ||
          (index === copiedIndex && state.tracker.resolveZodExport(node.callee) !== null)
        ) {
          const value = getSharedValue(argument, state.sourceCode);
          return (
            value !== null &&
            (isFunction(value) ||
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
 * length constraints are collected via `collectZodSchemaConstraints`,
 * so chained methods (`.length()` / `.min()` / `.max()`, `zod`)
 * and standalone checks passed to `.check(...)` (`z.length()` / `z.minLength()` / `z.maxLength()`, `zod/mini`)
 * are recognized by the same logic, whichever style the plugin's API uses.
 */
export function buildPreferTupleOverArrayLengthCreate(
  scope: ZodImportScope,
): (context: Readonly<RuleContext<MessageIds>>) => RuleListener {
  return function create(context) {
    const tracker = scope.createTracker({
      kind: 'value',
      settings: context.settings,
      sourceCode: context.sourceCode,
    });
    const {
      createSchemaVisitor,
      collectZodChainMethods,
      collectZodSchemaConstraints,
      isZodFactoryChainItem,
    } = tracker;

    return createSchemaVisitor({
      schemaType: 'array',
      onSchema(node, zodSchemaMeta): void {
        const methods = collectZodChainMethods(node);
        // After a property access (`z.array(x).element.length(2)`) the checks are another schema's.
        const head = methods.at(0);
        if (!head || !isZodFactoryChainItem(head)) {
          return;
        }

        const allConstraints = collectZodSchemaConstraints(node);
        // `z.array(x).array().min(2)`: past a type-changing method the checks bound another schema.
        const typeChangeAt = allConstraints.findIndex(
          (it) => it.origin === 'chained' && ZOD_TYPE_CHANGING_METHODS.includes(it.name),
        );
        const constraints =
          typeChangeAt === -1 ? allConstraints : allConstraints.slice(0, typeChangeAt);

        const candidates: Array<LengthCandidate> = [];
        for (const constraint of constraints) {
          const canonical = canonicalizeZodConstraintName(constraint, 'array');
          const candidateKind =
            canonical === null ? undefined : LENGTH_CONSTRAINT_KINDS.get(canonical);
          if (candidateKind) {
            candidates.push({
              kind: candidateKind,
              constraint,
              countArgument: constraint.node.arguments.at(0) ?? null,
            });
          }
        }

        // Nothing to flag. (`nonempty` on its own is left alone.)
        if (candidates.length === 0) {
          return;
        }

        // `.nonempty()` is itself a typed length constraint:
        // a fix that keeps it would produce a tuple carrying a method tuples don't have.
        const hasNonempty = constraints.some((it) => it.name === 'nonempty');

        const lengthCandidates = candidates.filter((it) => it.kind === 'length');
        const minCandidates = candidates.filter((it) => it.kind === 'min');
        const maxCandidates = candidates.filter((it) => it.kind === 'max');

        // Decide the reported kind, where the element count comes from,
        // and which constraints the autofix removes (`null` → report-only).
        let kind: LengthConstraintKind;
        let countArgument: TSESTree.Node | null;
        let removable: Array<ZodSchemaConstraint> | null;

        if (candidates.length === 1 && lengthCandidates.length === 1 && !hasNonempty) {
          // `length(n)` sole → fixed-length tuple.
          const [only] = lengthCandidates;
          kind = 'length';
          ({ countArgument } = only);
          removable = [only.constraint];
        } else if (
          candidates.length === 2 &&
          minCandidates.length === 1 &&
          maxCandidates.length === 1 &&
          !hasNonempty
        ) {
          // min + max with equal literal bounds ≡ exact length → fixed tuple.
          const [min] = minCandidates;
          const [max] = maxCandidates;
          const minValue = readIntegerLiteralValue(min.countArgument);
          const maxValue = readIntegerLiteralValue(max.countArgument);

          kind = 'length';
          ({ countArgument } = min);
          removable =
            minValue !== null && minValue === maxValue ? [min.constraint, max.constraint] : null;
        } else if (candidates.length === 1 && minCandidates.length === 1 && !hasNonempty) {
          // `min(n)` sole → rest tuple.
          const [only] = minCandidates;
          kind = 'min';
          ({ countArgument } = only);
          removable = [only.constraint];
        } else {
          // `max()` alone, several constraints, or a `nonempty()` companion → report-only.
          const chosen = lengthCandidates.at(0) ?? candidates[0];
          ({ kind, countArgument } = chosen);
          removable = null;
        }

        context.report({
          node,
          messageId: 'preferTuple',
          fix(fixer) {
            // What follows may not exist on the tuple the fix builds.
            if (readsZodSchemaKind(context.sourceCode, head.node)) {
              return null;
            }

            // `max` has no behavior-preserving tuple form,
            // and `removable` is null when the constraints don't reduce to a single length.
            if (kind === 'max' || removable === null) {
              return null;
            }

            const count = readIntegerLiteralValue(countArgument);
            if (count === null || count > MAX_FIXABLE_LENGTH) {
              return null;
            }

            // A second argument is a custom error, which a tuple has no place for.
            if (removable.some((it) => it.node.arguments.length > 1)) {
              return null;
            }

            // The tuple checks its length first: a check that rewrites the array before the bound
            // (`.overwrite(dedupe).min(2)`) would then run after it.
            const lastRemovable = Math.max(...removable.map((it) => constraints.indexOf(it)));
            if (
              constraints
                .slice(0, lastRemovable)
                .some((it) => ZOD_MUTATING_CHECK_NAMES.includes(it.name)) ||
              hasOpaqueZodCheck({
                methods,
                constraints,
                fromChainIndex: 1,
                toChainIndex: Math.max(...removable.map((it) => it.chainIndex)),
              })
            ) {
              return null;
            }

            // Bail on named imports (e.g. `array(...)`):
            // rewriting to `tuple(...)` would require a `tuple` import we cannot safely add.
            if (zodSchemaMeta.schemaDecl === 'named') {
              return null;
            }

            // Need exactly one argument (the element schema) to build the tuple.
            if (!head.member || head.node.arguments.length !== 1) {
              return null;
            }

            const [element] = head.node.arguments;
            if (element.type === AST_NODE_TYPES.SpreadElement) {
              return null;
            }

            // A tuple lets trailing items be left out when their schema takes `undefined`.
            if (
              count > 0 &&
              mayAcceptUndefined(element, { tracker, sourceCode: context.sourceCode })
            ) {
              return null;
            }

            const removeFixes = buildZodConstraintsRemoveFix({
              fixer,
              methods,
              constraints: removable,
              sourceCode: context.sourceCode,
            });
            if (removeFixes === null) {
              return null;
            }

            // The tuple evaluates the element once per copy instead of once.
            const copies = kind === 'min' ? count + 1 : count;
            if (
              copies !== 1 &&
              !isRepeatable(element, {
                tracker,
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
            const tupleArguments = kind === 'min' ? `[${items}], ${elementText}` : `[${items}]`;

            return [
              fixer.replaceText(head.member.property, 'tuple'),
              fixer.replaceText(element, tupleArguments),
              ...removeFixes,
            ];
          },
        });
      },
    });
  };
}
