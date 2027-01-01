import type { TSESTree } from '@typescript-eslint/types';
import { AST_NODE_TYPES } from '@typescript-eslint/types';

import { hasCommentInRange } from '../has-comment-in-range.js';
import { readsZodSchemaKind } from '../reads-zod-schema-kind.js';
import type { RuleContext, RuleListener } from '../rule-types.js';
import type { ZodImportScope } from '../zod-import-scope.js';

export function buildPreferEnumOverLiteralUnionCreate(
  scope: ZodImportScope,
): (context: Readonly<RuleContext<'useEnum'>>) => RuleListener {
  return function create(context) {
    const file = scope.read(context);

    /** A bare `z.literal('…')`'s source text: a chained method or a params argument would be lost. */
    function literalText(element: TSESTree.ArrayExpression['elements'][number]): string | null {
      const literal = element && file.getChain(element);
      if (
        literal?.factory !== 'literal' ||
        literal.calls.length !== 1 ||
        literal.node.arguments.length !== 1
      ) {
        return null;
      }
      const [argument] = literal.node.arguments;
      return argument.type === AST_NODE_TYPES.Literal && typeof argument.value === 'string'
        ? argument.raw
        : null;
    }

    return file.visitSchemas({
      factory: 'union',
      onSchema({ node, factoryCall }): void {
        const unionArgument = factoryCall.node.arguments.at(0);
        if (
          unionArgument?.type !== AST_NODE_TYPES.ArrayExpression ||
          unionArgument.elements.length === 0
        ) {
          return;
        }

        const zodLiteralStrings = unionArgument.elements.map((element) => literalText(element));
        if (zodLiteralStrings.some((it) => it === null)) {
          return;
        }

        context.report({
          node,
          messageId: 'useEnum',
          fix(fixer) {
            const callee = factoryCall.member;
            // What follows may not exist on the enum the fix builds.
            if (!callee || readsZodSchemaKind(context.sourceCode, factoryCall.node)) {
              return null;
            }

            // The member list is rewritten from the literal values alone.
            if (hasCommentInRange(context.sourceCode, unionArgument.range)) {
              return null;
            }

            return [
              fixer.replaceText(callee.property, 'enum'),
              fixer.replaceText(unionArgument, `[${zodLiteralStrings.join(', ')}]`),
            ];
          },
        });
      },
    });
  };
}
