import type { TSESTree } from '@typescript-eslint/types';
import { AST_NODE_TYPES } from '@typescript-eslint/types';

import { buildZodChainRemoveMethodFix } from '../build-zod-chain-remove-method-fix.js';
import type { ZodSchemaBaseType } from '../get-zod-schema-base-type.js';
import { getZodSchemaBaseType } from '../get-zod-schema-base-type.js';
import { hasCommentInRange } from '../has-comment-in-range.js';
import { mayRewriteZodValueBetween } from '../has-opaque-zod-check.js';
import { readIntegerLiteralValue } from '../read-integer-literal-value.js';
import type { RuleContext, RuleFix, RuleFixer, RuleListener, SourceCode } from '../rule-types.js';
import type { ZodCheckDomain } from '../zod-check-vocabulary.js';
import { canonicalizeZodConstraintName, getZodCheckDescriptor } from '../zod-check-vocabulary.js';
import type { ZodFile } from '../zod-file.js';
import type { ZodImportScope } from '../zod-import-scope.js';
import type { ZodSchemaConstraint } from '../zod-schema.js';

interface DomainBound {
  kind: 'lower' | 'upper' | 'exact';
  constraint: ZodSchemaConstraint;
}

/** The bound's count, or `null` when it is not a literal or carries a message. */
function readBoundValue(constraint: ZodSchemaConstraint): number | null {
  const { arguments: callArguments } = constraint.node;
  return callArguments.length === 1 ? readIntegerLiteralValue(callArguments[0]) : null;
}

/**
 * Renames a bound call to the exact check: `.min(3)` → `.length(3)`,
 * `z.minLength(3)` → `z.length(3)`, `minLength(3)` → `length(3)`.
 * `null` for a computed callee, or a named import the file lacks.
 */
function buildBoundRenameFix(opts: {
  fixer: RuleFixer;
  constraint: ZodSchemaConstraint;
  exactCheckName: string;
  file: ZodFile;
}): RuleFix | null {
  const { fixer, constraint, exactCheckName, file } = opts;
  const { callee } = constraint.node;

  if (callee.type === AST_NODE_TYPES.Identifier) {
    const text = file.getExportText(exactCheckName, callee, file.getImport(callee));
    return text === null ? null : fixer.replaceText(callee, text);
  }

  // Chained method or namespaced check — only the property name changes,
  // and a computed one (`z['minLength'](3)`) has no name to change.
  const member = file.getChain(constraint.node)?.calls.at(-1)?.member;
  return member ? fixer.replaceText(member.property, exactCheckName) : null;
}

/**
 * Removes the redundant bound: a chained method,
 * the whole `.check(...)` when the bound was its only argument,
 * or that argument plus one separator.
 */
function buildBoundRemoveFix(opts: {
  fixer: RuleFixer;
  constraint: ZodSchemaConstraint;
  sourceCode: SourceCode;
}): RuleFix | null {
  const { fixer, constraint, sourceCode } = opts;
  const { call, node, origin } = constraint;
  const callArguments = call.node.arguments;

  if (origin === 'chained' || callArguments.length === 1) {
    return buildZodChainRemoveMethodFix({ fixer, method: call, sourceCode });
  }

  // There is a neighbour to swallow the separator with.
  const index = callArguments.indexOf(node);
  const range: TSESTree.Range =
    index === 0
      ? [node.range[0], callArguments[1].range[0]]
      : [callArguments[index - 1].range[1], node.range[1]];

  return hasCommentInRange(sourceCode, range) ? null : fixer.removeRange(range);
}

/** Domains with an exact check of the same name to collapse into; `value` has none. */
export type CollapsibleBoundDomain = Extract<ZodCheckDomain, 'length' | 'size'>;

/** Options for {@link buildCollapseEqualBoundsCreate}. */
export interface CollapseEqualBoundsOptions<TMessageIds extends string> {
  scope: ZodImportScope;

  /** `getZodSchemaBaseType` values to apply to; `['string']` covers the top-level formats. */
  baseTypes: ReadonlyArray<ZodSchemaBaseType>;

  /** Which bounds pair up: string/array `length`, or set/map `size`. */
  domain: CollapsibleBoundDomain;

  /** Message reported on the schema. */
  messageId: TMessageIds;
}

/**
 * Collapses an equal lower/upper bound pair into the exact check of the same domain:
 * `z.string().min(3).max(3)` → `z.string().length(3)`.
 *
 * Bounds are matched by meaning (`bound.kind`, `bound.domain`) through the shared check vocabulary,
 * so both API styles work from one implementation.
 * Stays silent — rather than reporting unfixably —
 * whenever the pair is not provably the exact check: a non-literal or error-message argument,
 * a bound with its value baked in (`nonempty`), a mutating or opaque check between the two,
 * a type-changing method before the second bound, a chain resumed after a property access,
 * or more bounds than a single pair.
 * Those belong to `no-conflicting-checks`.
 */
export function buildCollapseEqualBoundsCreate<TMessageIds extends string>(
  options: CollapseEqualBoundsOptions<TMessageIds>,
): (context: Readonly<RuleContext<TMessageIds>>) => RuleListener {
  const { scope, baseTypes, domain, messageId } = options;

  return function create(context) {
    const file = scope.read(context);

    return file.visitSchemas({
      onSchema(schema): void {
        const { node, factory, typeEnd } = schema;
        const baseType = factory === null ? null : getZodSchemaBaseType(factory);
        if (baseType === null || !baseTypes.includes(baseType)) {
          return;
        }

        // `.min(3).array().max(3)`: what follows bounds another schema.
        const constraints = schema.constraints.filter((it) => it.callIndex < typeEnd);

        const bounds: Array<DomainBound> = [];
        for (const constraint of constraints) {
          const canonicalName = canonicalizeZodConstraintName(constraint, baseType);
          const bound = getZodCheckDescriptor(canonicalName)?.bound;

          if (bound?.domain !== domain) {
            continue;
          }

          // `nonempty` is `>= 1` with no argument to compare.
          if (bound.fixedValue !== undefined) {
            return;
          }

          bounds.push({ kind: bound.kind, constraint });
        }

        // An exact check already present, or a repeated bound, is a conflict.
        const [firstBound, secondBound] = bounds;
        if (
          bounds.length !== 2 ||
          firstBound.kind === secondBound.kind ||
          bounds.some((it) => it.kind === 'exact')
        ) {
          return;
        }

        const value = readBoundValue(firstBound.constraint);
        if (value === null || value !== readBoundValue(secondBound.constraint)) {
          return;
        }

        // `.min(3).trim().max(3)`: the second bound sees the trimmed value.
        if (mayRewriteZodValueBetween(schema, firstBound.constraint, secondBound.constraint)) {
          return;
        }

        context.report({
          node,
          messageId,
          fix(fixer) {
            const renameFix = buildBoundRenameFix({
              fixer,
              constraint: firstBound.constraint,
              exactCheckName: domain,
              file,
            });
            if (renameFix === null) {
              return null;
            }

            const removeFix = buildBoundRemoveFix({
              fixer,
              constraint: secondBound.constraint,
              sourceCode: context.sourceCode,
            });

            return removeFix === null ? null : [renameFix, removeFix];
          },
        });
      },
    });
  };
}
