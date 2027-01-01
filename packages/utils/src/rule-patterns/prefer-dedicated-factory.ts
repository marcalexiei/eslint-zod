import type { ZodMethodName } from '@eslint-zod/zod-api';

import { buildZodChainRemoveMethodFix } from '../build-zod-chain-remove-method-fix.js';
import { hasCommentInRange } from '../has-comment-in-range.js';
import type { RuleContext, RuleListener } from '../rule-types.js';
import type { ZodImportScope } from '../zod-import-scope.js';
import { restoresZodMetadata } from '../zod-metadata.js';

/** Methods that set how unknown keys are handled, each overriding the previous one. */
const CATCHALL_METHODS: ReadonlySet<string> = new Set<ZodMethodName>([
  'catchall',
  'loose',
  'merge',
  'passthrough',
  'strict',
  'strip',
]);

/** Options for {@link buildPreferDedicatedFactoryCreate}. */
export interface PreferDedicatedFactoryOptions<TMessageIds extends string> {
  scope: ZodImportScope;

  /** Modifiers chained on `object` that the dedicated factory replaces (e.g. `passthrough`, `loose`). */
  modifierMethods: ReadonlyArray<string>;

  /** The dedicated factory to use instead (e.g. `looseObject`). */
  replacementFactoryName: string;

  /** Message reported on the modifier call. */
  messageId: TMessageIds;
}

/**
 * Prefers a dedicated object factory over `object` plus a chained modifier (`z.looseObject()` over `z.object().passthrough()`).
 * The fix renames the factory and drops the modifier;
 * it bails on named imports (would need a new import), on a modifier with arguments (nowhere to put them),
 * when a method that would override the hoisted modifier sits before it,
 * when the modifier is called on a parenthesized receiver,
 * when a comment would be dropped,
 * and when the modifier drops a description the factory form would keep.
 */
export function buildPreferDedicatedFactoryCreate<TMessageIds extends string>(
  options: PreferDedicatedFactoryOptions<TMessageIds>,
): (context: Readonly<RuleContext<TMessageIds>>) => RuleListener {
  const { scope, modifierMethods, replacementFactoryName, messageId } = options;

  return function create(context) {
    const { sourceCode } = context;

    return scope.read(context).visitSchemas({
      factory: 'object',
      onSchema(schema): void {
        const { factoryCall, methods } = schema;
        const modifierIndex = methods.findIndex((it) => modifierMethods.includes(it.name));
        if (modifierIndex === -1) {
          return;
        }
        const modifier = methods[modifierIndex];

        context.report({
          node: modifier.node,
          messageId,
          fix(fixer) {
            const factoryCallee = factoryCall.member;
            if (
              !factoryCallee ||
              modifier.node.arguments.length > 0 ||
              methods.slice(0, modifierIndex).some((it) => CATCHALL_METHODS.has(it.name)) ||
              restoresZodMetadata(schema, schema.calls.indexOf(modifier)) ||
              // Only the factory's namespace is kept.
              hasCommentInRange(sourceCode, factoryCallee.range)
            ) {
              return null;
            }

            const removeModifier = buildZodChainRemoveMethodFix({
              fixer,
              method: modifier,
              sourceCode,
            });
            return removeModifier
              ? [
                  fixer.replaceText(
                    factoryCallee,
                    `${sourceCode.getText(factoryCallee.object)}.${replacementFactoryName}`,
                  ),
                  removeModifier,
                ]
              : null;
          },
        });
      },
    });
  };
}
