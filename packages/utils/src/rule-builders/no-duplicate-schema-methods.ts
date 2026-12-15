import type { ZodExportName, ZodMethodName } from '@eslint-zod/zod-api';
import type { TSESTree } from '@typescript-eslint/types';
import { AST_NODE_TYPES } from '@typescript-eslint/types';

import { areSameArguments } from '../are-same-arguments.js';
import type { ZodSchemaConstraint } from '../collect-zod-schema-constraints.js';
import { isZodCheckMethodName } from '../collect-zod-schema-constraints.js';
import type { ZodSchemaMeta } from '../detect-zod-schema-root-node.js';
import { getArgumentValue } from '../get-binding-initializer.js';
import { mayRewriteZodValue } from '../has-opaque-zod-check.js';
import { readsZodSchemaKind } from '../reads-zod-schema-kind.js';
import type { RuleContext, RuleListener, SourceCode } from '../rule-types.js';
import type { ZodImportScope } from '../zod-import-scope.js';
import { METADATA_DROPPING_METHODS, mayWriteZodDescription } from '../zod-metadata.js';
import { ZOD_MUTATING_CHECK_NAMES } from '../zod-mutating-check-names.js';
import { ZOD_NON_SCHEMA_HELPER_NAMES } from '../zod-non-schema-helper-names.js';
import type { ZodTypeChangingMethod } from '../zod-type-changing-methods.js';
import { ZOD_TYPE_CHANGING_METHODS } from '../zod-type-changing-methods.js';

/** Each unreachable entry of `TExcluded` becomes the reason, so listing one is a type error. */
export type NoDuplicateSchemaMethodsExclusions<TExcluded extends ReadonlyArray<string>> = {
  readonly [K in keyof TExcluded]: TExcluded[K] extends ZodTypeChangingMethod
    ? `'${TExcluded[K]}' starts a new chain segment, so excluding it is dead code`
    : TExcluded[K] extends 'check' | 'with'
      ? `'${TExcluded[K]}' is never compared, only its arguments, so excluding it is dead code`
      : TExcluded[K];
};

/** A chained method or a `.check(...)` argument. */
type AppliedCheck = Pick<ZodSchemaConstraint, 'name' | 'node'>;

/** Rewrites that cannot put whitespace back at the edges. */
const TRIM_KEEPING_CHECKS: ReadonlySet<string> = new Set<ZodExportName | ZodMethodName>([
  'slugify',
  'toLowerCase',
  'toUpperCase',
]);

/** Wrappers a rewrite can see or undo, so both of two repeats can matter. */
const VALUE_JUDGING_WRAPPERS: ReadonlySet<string> = new Set<ZodMethodName>([
  'catch',
  'nonoptional',
  'readonly',
]);

/** Wrappers peeled one at a time, so a later `.unwrap()` can need both of two repeats. */
const PEELABLE_WRAPPERS: ReadonlySet<string> = new Set<ZodMethodName>([
  'catch',
  'default',
  'exactOptional',
  'nonoptional',
  'nullable',
  'nullish',
  'optional',
  'prefault',
  'readonly',
]);

/** Methods applied to each key an object has at that point. */
const KEY_WISE_METHODS: ReadonlySet<string> = new Set<ZodMethodName>([
  'exactPartial',
  'partial',
  'required',
]);

/** Methods whose argument selects what they apply to, so only identical calls repeat. */
const SELECTIVE_METHODS: ReadonlySet<string> = new Set([
  ...KEY_WISE_METHODS,
  'exclude' satisfies ZodMethodName,
  'extract' satisfies ZodMethodName,
]);

/** Methods adding keys to an object. */
const KEY_ADDING_METHODS: ReadonlySet<string> = new Set<ZodMethodName>([
  'extend',
  'merge',
  'safeExtend',
]);

/** Whether evaluating `node` again gives the same value, so equal text means an equal argument. */
function isSameOnEachRead(node: TSESTree.Node): boolean {
  switch (node.type) {
    case AST_NODE_TYPES.Identifier:
    case AST_NODE_TYPES.Literal:
      return true;
    case AST_NODE_TYPES.ArrayExpression:
      return node.elements.every((it) => it === null || isSameOnEachRead(it));
    case AST_NODE_TYPES.ObjectExpression:
      return node.properties.every((it) => isSameOnEachRead(it));
    case AST_NODE_TYPES.Property:
      return (!node.computed || isSameOnEachRead(node.key)) && isSameOnEachRead(node.value);
    case AST_NODE_TYPES.SpreadElement:
      return isSameOnEachRead(node.argument);
    case AST_NODE_TYPES.MemberExpression:
      return isSameOnEachRead(node.object) && (!node.computed || isSameOnEachRead(node.property));
    case AST_NODE_TYPES.TSAsExpression:
    case AST_NODE_TYPES.TSSatisfiesExpression:
      return isSameOnEachRead(node.expression);
    default:
      return false;
  }
}

interface AppliedEntry extends AppliedCheck {
  /** Written at the reported chain rather than behind its binding. */
  local: boolean;
  args: ReadonlyArray<TSESTree.Node>;
}

/** What a check is compared by; `null` when it cannot be known statically. */
function getCheckKey(check: AppliedCheck, sourceCode: Readonly<SourceCode>): string | null {
  if (SELECTIVE_METHODS.has(check.name)) {
    const args = check.node.arguments;
    return args.every((it) => isSameOnEachRead(it))
      ? `${check.name}(${args.map((it) => sourceCode.getText(it)).join()})`
      : null;
  }
  if (check.name !== 'normalize') {
    return check.name;
  }
  // `normalize()` defaults to `NFC`, as `String.prototype.normalize` does.
  const form = check.node.arguments.at(0);
  if (!form) {
    return 'normalize(NFC)';
  }
  const value = getArgumentValue(sourceCode, form);
  return value?.type === AST_NODE_TYPES.Literal && typeof value.value === 'string'
    ? `normalize(${value.value})`
    : null;
}

/** Drops the checks made before a value change, which judged another value. */
function forgetValueChecks(seen: Map<string, AppliedEntry>, changedBy: string): void {
  for (const [key, { name }] of seen) {
    const stillHolds =
      name === 'clone' ||
      name === 'describe' ||
      (METADATA_DROPPING_METHODS.has(name) && !VALUE_JUDGING_WRAPPERS.has(name)) ||
      (name === 'trim' && TRIM_KEEPING_CHECKS.has(changedBy)) ||
      // `trim()` only drops whitespace, so it cannot undo a rewrite.
      (changedBy === 'trim' && ZOD_MUTATING_CHECK_NAMES.includes(name));
    if (!stillHolds) {
      seen.delete(key);
    }
  }
}

/** Whether a repeat of `entry` can matter again once `method` is called. */
function isUndoneBy({ name, local }: AppliedEntry, method: string): boolean {
  return (
    (name === 'describe' && METADATA_DROPPING_METHODS.has(method)) ||
    // What `catch` returned can still fail here, leaving the next `catch` to handle it.
    (name === 'catch' && (method === 'refine' || isZodCheckMethodName(method))) ||
    (KEY_WISE_METHODS.has(name) && KEY_ADDING_METHODS.has(method)) ||
    // Inline, the earlier wrapper or object mode could be deleted instead; a shared one cannot.
    (!local && name !== method && METADATA_DROPPING_METHODS.has(name))
  );
}

/** Whether the calls at `node` continue from a value a schema returned: `schema.parse(x).name.trim()`. */
function continuesFromNonSchemaValue(meta: ZodSchemaMeta, localCallCount: number): boolean {
  return meta.methods
    .slice(0, Math.max(0, meta.methods.length - localCallCount))
    .some((name) => ZOD_NON_SCHEMA_HELPER_NAMES.includes(name));
}

/** Message ids reported by the rule; implemented by each plugin's `messages`. */
export type NoDuplicateSchemaMethodsMessageIds =
  'noDuplicateSchemaMethod' | 'noDuplicateSchemaMethodOnBinding';

/**
 * Reports a method called twice in one chain segment, the excluded ones aside,
 * and a repeat among `comparedCheckArguments` passed to `.check(...)`.
 * A repeat counts only while the earlier call is still in effect.
 * A chain continuing from a local schema is read whole, and only a repeat written at it is reported.
 */
export function buildNoDuplicateSchemaMethodsCreate<const TExcluded extends ReadonlyArray<string>>(
  scope: ZodImportScope,
  excludedMethods: NoDuplicateSchemaMethodsExclusions<TExcluded>,
  comparedCheckArguments: ReadonlyArray<string> = [],
): (context: Readonly<RuleContext<NoDuplicateSchemaMethodsMessageIds>>) => RuleListener {
  const excluded: ReadonlyArray<string> = excludedMethods;

  return function create(context) {
    const { sourceCode } = context;
    const {
      createSchemaVisitor,
      collectZodSchemaChain,
      collectZodChainConstraints,
      isZodFactoryChainItem,
    } = scope.createTracker({ kind: 'value', settings: context.settings, sourceCode });

    return createSchemaVisitor({
      localSchemas: true,
      onSchema(node, meta): void {
        const { methods, localStart, binding } = collectZodSchemaChain(node);
        if (continuesFromNonSchemaValue(meta, methods.length - localStart)) {
          return;
        }
        // Read only when the chain has a `.check(...)`.
        let constraints: Array<ZodSchemaConstraint> | undefined;
        const seen = new Map<string, AppliedEntry>();

        // Records `check`, and reports it on `reported` when it repeats one still in effect.
        const apply = (check: AppliedEntry, reported: TSESTree.Node, tracked: boolean): void => {
          const key = tracked ? getCheckKey(check, sourceCode) : null;
          const earlier = key === null ? undefined : seen.get(key);
          // Across the binding only an identical call repeats: `base.min(5)` narrows a shared `base.min(3)`.
          // A clone never does, and the key of `normalize` already holds its argument.
          const repeated =
            earlier !== undefined &&
            (earlier.local === check.local ||
              (check.name !== 'clone' &&
                (check.name === 'normalize' ||
                  areSameArguments(earlier.args, check.args, sourceCode))));
          if (mayWriteZodDescription(check)) {
            seen.delete('describe');
          }
          if (!repeated && mayRewriteZodValue(check.name)) {
            forgetValueChecks(seen, check.name);
          }
          if (key !== null) {
            seen.set(key, check);
          }
          if (
            !repeated ||
            // A repeat behind the binding is reported on the binding's own chain.
            !check.local ||
            (PEELABLE_WRAPPERS.has(check.name) && readsZodSchemaKind(sourceCode, check.node))
          ) {
            return;
          }
          context.report({
            node: reported,
            messageId:
              binding && !earlier.local
                ? 'noDuplicateSchemaMethodOnBinding'
                : 'noDuplicateSchemaMethod',
            data: { method: check.name, binding: binding?.name ?? '' },
          });
        };

        for (const [index, method] of methods.entries()) {
          const local = index >= localStart;
          for (const [key, entry] of seen) {
            if (isUndoneBy(entry, method.name)) {
              seen.delete(key);
            }
          }
          // A type-changing method starts a new segment: what follows constrains a different schema.
          if (ZOD_TYPE_CHANGING_METHODS.includes(method.name)) {
            seen.clear();
          } else if (ZOD_NON_SCHEMA_HELPER_NAMES.includes(method.name)) {
            // What follows is called on a parse result or the like, not on a schema.
            break;
          } else if (isZodCheckMethodName(method.name)) {
            for (const argument of method.node.arguments) {
              constraints ??= collectZodChainConstraints(methods);
              const check = constraints.find((it) => it.node === argument);
              if (check) {
                apply(
                  { ...check, local, args: check.node.arguments },
                  check.node,
                  comparedCheckArguments.includes(check.name),
                );
              } else {
                // A custom check may rewrite the value or the description.
                seen.delete('describe');
                forgetValueChecks(seen, 'check');
              }
            }
          } else {
            // A wrapper factory takes the schema first: `z.optional(schema)` is `schema.optional()`.
            const isWrapperFactory =
              PEELABLE_WRAPPERS.has(method.name) && isZodFactoryChainItem(method);
            const args = method.node.arguments.slice(isWrapperFactory ? 1 : 0);
            apply({ ...method, local, args }, node, !excluded.includes(method.name));
          }
        }
      },
    });
  };
}
