import type { ZodExportName } from '@eslint-zod/zod-api';
import type { TSESTree } from '@typescript-eslint/types';

import { buildZodChainRemoveMethodFix } from '../build-zod-chain-remove-method-fix.js';
import { buildZodWrapperUnwrapFix } from '../build-zod-wrapper-unwrap-fix.js';
import { getOpaqueCheckIndexes, mayRewriteZodValue } from '../has-opaque-zod-check.js';
import { isZodImmutableFactoryName } from '../is-zod-immutable-factory-name.js';
import { readsZodSchemaKind } from '../reads-zod-schema-kind.js';
import type { ReportFixFunction, RuleContext, RuleListener } from '../rule-types.js';
import type { ZodImportScope } from '../zod-import-scope.js';
import { restoresZodMetadata } from '../zod-metadata.js';
import type { ZodCall, ZodSchema } from '../zod-schema.js';

type MessageIds = 'unnecessaryReadonly' | 'removeReadonly';

/**
 * Wrapper factories whose output immutability equals their first argument's (e.g. `z.optional(z.string())` is as immutable as `z.string()`).
 */
const PASSTHROUGH_WRAPPERS: ReadonlySet<string> = new Set<ZodExportName>([
  '_default',
  'catch',
  'default',
  'nonoptional',
  'nullable',
  'nullish',
  'optional',
]);

/** Passthrough wrappers that can return a value their argument never produced. */
const BYPASSING_WRAPPERS: ReadonlySet<string> = new Set<ZodExportName>([
  '_default',
  'catch',
  'default',
]);

type Immutability = 'immutable' | 'readonly' | 'unknown';

/**
 * Builds the `create` function for the `no-unnecessary-readonly` rule.
 *
 * Handles both API spellings with the same logic:
 * the chained `.readonly()` method (`zod`) and the `z.readonly(inner)` wrapper (`zod/mini`).
 * A `readonly` is reported when the schema it wraps is already immutable —
 * its base type is a primitive/scalar (`isZodImmutableFactoryName`, looked up through passthrough wrappers such as `optional`) or it is itself already `readonly`.
 */
export function buildNoUnnecessaryReadonlyCreate(
  scope: ZodImportScope,
): (context: Readonly<RuleContext<MessageIds>>) => RuleListener {
  return function create(context) {
    const { sourceCode } = context;
    const file = scope.read(context);

    /** The schema written as a factory's first argument. */
    function readArgument({ node }: ZodCall): ZodSchema | null {
      const argument = node.arguments.at(0);
      return argument ? file.getChain(argument) : null;
    }

    /** Immutability of `schema`, up to the call at `endIndex`. */
    function classify(schema: ZodSchema | null, endIndex?: number): Immutability {
      if (!schema || schema.factory === null || schema.binding) {
        return 'unknown';
      }
      const { factory, calls, constraints } = schema;
      const names = calls.slice(0, endIndex).map((it) => it.name);
      if (schema.typeEnd < names.length) {
        return 'unknown';
      }

      const rewriteIndexes = new Set([
        ...getOpaqueCheckIndexes(schema),
        ...constraints.filter((it) => mayRewriteZodValue(it.name)).map((it) => it.callIndex),
      ]);
      // `default` and `catch` skip the inner `readonly`, and a rewrite replaces what it froze.
      const bypassAt = names.findLastIndex(
        (name, index) => index > 0 && (BYPASSING_WRAPPERS.has(name) || rewriteIndexes.has(index)),
      );
      // Index 0 is the `z.readonly(inner)` wrapper.
      if (names.lastIndexOf('readonly') > bypassAt) {
        return 'readonly';
      }
      if (isZodImmutableFactoryName(factory)) {
        return 'immutable';
      }
      if (PASSTHROUGH_WRAPPERS.has(factory)) {
        // A passthrough wrapper is as immutable as its first argument.
        const inner = classify(readArgument(calls[0]));
        return inner === 'readonly' && (bypassAt !== -1 || BYPASSING_WRAPPERS.has(factory))
          ? 'unknown'
          : inner;
      }
      return 'unknown';
    }

    function report(
      call: TSESTree.CallExpression,
      restoresMetadata: boolean,
      remove: ReportFixFunction,
    ): void {
      context.report({
        node: call,
        messageId: 'unnecessaryReadonly',
        suggest: [
          {
            messageId: 'removeReadonly',
            fix: (fixer): ReturnType<ReportFixFunction> =>
              restoresMetadata || readsZodSchemaKind(sourceCode, call) ? null : remove(fixer),
          },
        ],
      });
    }

    return file.visitSchemas({
      onSchema(schema): void {
        // Wrapper form: `z.readonly(inner)` (`zod/mini`).
        const { factory, factoryCall } = schema;
        if (factory === 'readonly' && factoryCall?.node.arguments.length === 1) {
          const wrapperCall = factoryCall.node;
          const inner = readArgument(factoryCall);
          if (inner && classify(inner) !== 'unknown') {
            report(wrapperCall, restoresZodMetadata(inner), (fixer) =>
              buildZodWrapperUnwrapFix({ fixer, sourceCode, wrapperCall }),
            );
          }
        }

        // Chained form: `schema.readonly()` (`zod`).
        for (const [index, method] of schema.calls.entries()) {
          if (
            method.name === 'readonly' &&
            method !== factoryCall &&
            classify(schema, index) !== 'unknown'
          ) {
            report(method.node, restoresZodMetadata(schema, index), (fixer) =>
              buildZodChainRemoveMethodFix({ fixer, method, sourceCode }),
            );
          }
        }
      },
    });
  };
}
