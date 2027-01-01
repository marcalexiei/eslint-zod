import type { RuleContext, RuleListener } from '../rule-types.js';
import type { ZodImportScope } from '../zod-import-scope.js';

type MessageIds = 'useEnum';

/**
 * Builds the `create` function for the `no-native-enum` rule.
 *
 * `nativeEnum` is a plain namespace factory in both `zod` and `zod/mini`,
 * so the same detection and rename fix serve both plugins unchanged.
 */
export function buildNoNativeEnumCreate(
  scope: ZodImportScope,
): (context: Readonly<RuleContext<MessageIds>>) => RuleListener {
  return function create(context) {
    return scope.read(context).visitSchemas({
      factory: 'nativeEnum',
      onSchema({ node, factoryCall }): void {
        // A named import (`nativeEnum(Color)`) would need an `enum` one, so it gets no fix.
        const factoryName = factoryCall.member?.property;

        context.report({
          node,
          messageId: 'useEnum',
          fix: (fixer) => (factoryName ? fixer.replaceText(factoryName, 'enum') : null),
        });
      },
    });
  };
}
