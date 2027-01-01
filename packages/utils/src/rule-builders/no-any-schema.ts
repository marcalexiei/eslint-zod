import type { RuleContext, RuleFix, RuleListener } from '../rule-types.js';
import type { ZodImportScope } from '../zod-import-scope.js';

type MessageIds = 'noZAny' | 'useUnknown';

export function buildNoAnySchemaCreate(
  scope: ZodImportScope,
): (context: Readonly<RuleContext<MessageIds>>) => RuleListener {
  return function create(context) {
    return scope.read(context).visitSchemas({
      factory: 'any',
      onSchema({ node, factoryCall }): void {
        const factoryName = factoryCall.member?.property;

        context.report({
          node,
          messageId: 'noZAny',
          suggest: factoryName
            ? [
                {
                  messageId: 'useUnknown',
                  fix(fixer): RuleFix {
                    return fixer.replaceText(factoryName, 'unknown');
                  },
                },
              ]
            : [],
        });
      },
    });
  };
}
