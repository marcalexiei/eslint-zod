import type { OptionsWithDefaults } from '../create-rule-creator.js';
import type { ReportSuggestionArray, RuleContext, RuleFix, RuleListener } from '../rule-types.js';
import type { ZodImportScope } from '../zod-import-scope.js';
import { ZOD_OBJECT_METHODS } from '../zod-object-methods.js';
import type { ZodObjectMethod } from '../zod-object-methods.js';

type MessageIds = 'consistentMethod' | 'useMethod';

export { ZOD_OBJECT_METHODS } from '../zod-object-methods.js';

export interface ConsistentObjectSchemaTypeOptions {
  allow: Array<ZodObjectMethod>;
}

export function buildConsistentObjectSchemaTypeCreate(
  scope: ZodImportScope,
): (
  context: Readonly<RuleContext<MessageIds, [ConsistentObjectSchemaTypeOptions]>>,
  options: Readonly<OptionsWithDefaults<[ConsistentObjectSchemaTypeOptions]>>,
) => RuleListener {
  return function create(context, [{ allow: allowedList }]) {
    return scope.read(context).visitSchemas({
      factory: ZOD_OBJECT_METHODS,
      onSchema({ node, factory, factoryCall }): void {
        if (allowedList.includes(factory)) {
          return;
        }
        // The factory, not `node.callee`: that is the last call (`.optional` in `z.object({}).optional()`).
        const factoryName = factoryCall.member?.property;

        context.report({
          node,
          messageId: 'consistentMethod',
          data: { actual: factory, allowedList: allowedList.join(',') },
          suggest: factoryName
            ? allowedList.map<ReportSuggestionArray<MessageIds>[number]>((it) => ({
                messageId: 'useMethod',
                data: { expected: it },
                fix(fixer): RuleFix {
                  return fixer.replaceText(factoryName, it);
                },
              }))
            : [],
        });
      },
    });
  };
}
