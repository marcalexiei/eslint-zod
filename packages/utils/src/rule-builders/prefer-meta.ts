import { AST_NODE_TYPES } from '@typescript-eslint/types';

import type { RuleContext, RuleListener } from '../rule-types.js';
import type { ZodImportScope } from '../zod-import-scope.js';

type MessageIds = 'preferMeta';

/**
 * Builds the `create` function for the `prefer-meta` rule.
 *
 * Rewrites `describe(x)` to `meta({ description: x })`,
 * and reports without a fix when the call has no property to rename or no single argument to wrap.
 */
export function buildPreferMetaCreate(
  scope: ZodImportScope,
): (context: Readonly<RuleContext<MessageIds>>) => RuleListener {
  return function create(context) {
    return scope.read(context).visitSchemas({
      onSchema({ node, calls }): void {
        const describe = calls.find((it) => it.name === 'describe');
        if (!describe) {
          return;
        }

        context.report({
          node,
          messageId: 'preferMeta',
          fix(fixer) {
            const { member } = describe;
            const describeArg = describe.node.arguments.at(0);

            // A named import (`describe('…')`) has no property to rename,
            // and a missing or spread argument has no single value to wrap.
            if (!member || !describeArg || describeArg.type === AST_NODE_TYPES.SpreadElement) {
              return null;
            }

            return [
              fixer.replaceText(member.property, 'meta'),
              fixer.replaceText(
                describeArg,
                `{ description: ${context.sourceCode.getText(describeArg)} }`,
              ),
            ];
          },
        });
      },
    });
  };
}
