import { AST_NODE_TYPES } from '@typescript-eslint/types';

import type { RuleContext, RuleListener } from '../rule-types.js';
import type { ZodImportScope } from '../zod-import-scope.js';

type MessageIds = 'preferMeta';

/**
 * How a plugin's Zod entry point exposes `describe`.
 * `schema-method` (`zod`) chains it: `z.string().describe('…')`.
 * `standalone` (`zod/mini`) calls it as a factory: `z.describe('…')`.
 */
export type ZodDescribeApiStyle = 'schema-method' | 'standalone';

/**
 * Builds the `create` function for the `prefer-meta` rule.
 *
 * Rewrites `describe(x)` to `meta({ description: x })`,
 * and reports without a fix when the call has no property to rename or no single argument to wrap.
 */
export function buildPreferMetaCreate(
  scope: ZodImportScope,
  api: ZodDescribeApiStyle,
): (context: Readonly<RuleContext<MessageIds>>) => RuleListener {
  return function create(context) {
    const { createSchemaVisitor, collectZodChainMethods } = scope.createTracker({
      kind: 'value',
      settings: context.settings,
    });

    return createSchemaVisitor({
      schemaType: api === 'standalone' ? 'describe' : undefined,
      onSchema(node): void {
        const chain = collectZodChainMethods(node);
        // In `standalone`, the factory heads the chain, and an empty chain (`z['describe'](…)`) is still reported.
        const describe =
          api === 'standalone' ? chain.at(0) : chain.find((it) => it.name === 'describe');

        if (api === 'schema-method' && !describe) {
          return;
        }

        context.report({
          node,
          messageId: 'preferMeta',
          fix(fixer) {
            const member = describe?.member;
            const describeArg = describe?.node.arguments.at(0);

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
