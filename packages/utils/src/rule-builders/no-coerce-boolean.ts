import { AST_NODE_TYPES } from '@typescript-eslint/types';

import { hasCommentInRange } from '../has-comment-in-range.js';
import type { RuleContext, RuleFix, RuleListener } from '../rule-types.js';
import type { ZodImportScope } from '../zod-import-scope.js';

type MessageIds = 'noCoerceBoolean' | 'useStringbool';

export function buildNoCoerceBooleanCreate(
  scope: ZodImportScope,
): (context: Readonly<RuleContext<MessageIds>>) => RuleListener {
  return function create(context) {
    return scope.read(context).visitSchemas({
      factory: 'coerce.boolean',
      onSchema({ node, factoryCall }): void {
        // `z.stringbool()` maps `"true"`/`"false"` (and similar pairs) explicitly.
        // Only offered for the namespace form: `coerce.boolean()` would need a `stringbool` import.
        const callee = factoryCall.member;
        const coerce = callee?.object;

        context.report({
          node,
          messageId: 'noCoerceBoolean',
          suggest:
            callee &&
            coerce?.type === AST_NODE_TYPES.MemberExpression &&
            // the suggestion rewrites the whole callee
            !hasCommentInRange(context.sourceCode, callee.range)
              ? [
                  {
                    messageId: 'useStringbool',
                    fix(fixer): RuleFix {
                      const namespace = context.sourceCode.getText(coerce.object);
                      return fixer.replaceText(callee, `${namespace}.stringbool`);
                    },
                  },
                ]
              : [],
        });
      },
    });
  };
}
