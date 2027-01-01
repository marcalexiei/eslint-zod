import { AST_NODE_TYPES } from '@typescript-eslint/types';

import { buildZodChainRemoveMethodFix } from '../build-zod-chain-remove-method-fix.js';
import { buildZodWrapperUnwrapFix } from '../build-zod-wrapper-unwrap-fix.js';
import { readsZodSchemaKind } from '../reads-zod-schema-kind.js';
import type { RuleContext, RuleListener } from '../rule-types.js';
import type { ZodImportScope } from '../zod-import-scope.js';
import type { ZodCall, ZodSchema } from '../zod-schema.js';

type MessageIds = 'preferNullish';

/**
 * Builds the `create` function for the `prefer-nullish` rule.
 *
 * Handles both API spellings with the same logic:
 * - chained methods (`zod`): `schema.optional().nullable()` /
 * `schema.nullable().optional()` — the two methods must be directly adjacent in the chain.
 * - wrapper factories (`zod/mini`): `z.optional(z.nullable(inner))` /
 * `z.nullable(z.optional(inner))`,
 * where the outer wrapper's single argument is the other bare wrapper (no intervening chain, no extra arguments).
 *
 * Both cases are equivalent to `nullish` and are autofixed to it.
 */
export function buildPreferNullishCreate(
  scope: ZodImportScope,
): (context: Readonly<RuleContext<MessageIds>>) => RuleListener {
  return function create(context) {
    const { sourceCode } = context;
    const file = scope.read(context);

    /** Wrapper form (`zod/mini`): `z.optional(z.nullable(inner))`. */
    function checkWrapper(
      { factory, source }: ZodSchema,
      { node: wrapperCall, member }: ZodCall,
    ): void {
      const [argument] = wrapperCall.arguments;
      const inner = wrapperCall.arguments.length === 1 ? file.getChain(argument) : null;
      // The inner must be the *other* bare wrapper: a single argument,
      // and no trailing chain (which would carry checks we'd drop).
      if (
        inner?.factory !== (factory === 'optional' ? 'nullable' : 'optional') ||
        inner.calls.length !== 1 ||
        inner.node.arguments.length !== 1 ||
        inner.node.arguments[0].type === AST_NODE_TYPES.SpreadElement
      ) {
        return;
      }

      context.report({
        node: wrapperCall,
        messageId: 'preferNullish',
        fix(fixer) {
          // `nullish` is `optional(nullable(…))`, so only this order nests differently.
          if (factory === 'nullable' && readsZodSchemaKind(sourceCode, wrapperCall)) {
            return null;
          }

          const { callee } = wrapperCall;
          const isNamed = callee.type === AST_NODE_TYPES.Identifier;
          const nullish = isNamed ? file.getExportText('nullish', wrapperCall, source) : 'nullish';
          const target = isNamed ? callee : member?.property;
          const unwrapFix = buildZodWrapperUnwrapFix({
            fixer,
            sourceCode,
            wrapperCall: inner.node,
          });
          return target && nullish && unwrapFix
            ? [fixer.replaceText(target, nullish), unwrapFix]
            : null;
        },
      });
    }

    /** Chained form (`zod`): `schema.optional().nullable()`. */
    function checkChain({ methods }: ZodSchema): void {
      const optionalIndex = methods.findIndex((it) => it.name === 'optional');
      const nullableIndex = methods.findIndex((it) => it.name === 'nullable');
      // Only fire when the two methods are directly adjacent —
      // an intervening method (e.g. `.describe()`) makes merging into `.nullish()` unsafe.
      if (
        optionalIndex === -1 ||
        nullableIndex === -1 ||
        Math.abs(optionalIndex - nullableIndex) !== 1
      ) {
        return;
      }

      const earlier = methods[Math.min(optionalIndex, nullableIndex)];
      const later = methods[Math.max(optionalIndex, nullableIndex)];

      context.report({
        node: later.node,
        messageId: 'preferNullish',
        fix(fixer) {
          // `nullish` is `optional(nullable(…))`, so only this order nests differently.
          if (earlier.name === 'optional' && readsZodSchemaKind(sourceCode, later.node)) {
            return null;
          }
          // Both orderings collapse to `…nullish()`.
          const removeEarlier = buildZodChainRemoveMethodFix({
            fixer,
            method: earlier,
            sourceCode,
          });
          return later.member && removeEarlier
            ? [removeEarlier, fixer.replaceText(later.member.property, 'nullish')]
            : null;
        },
      });
    }

    return file.visitSchemas({
      onSchema(schema): void {
        const { factory, factoryCall } = schema;
        if (factoryCall && (factory === 'optional' || factory === 'nullable')) {
          checkWrapper(schema, factoryCall);
        } else {
          checkChain(schema);
        }
      },
    });
  };
}
