import type { TSESTree } from '@typescript-eslint/types';
import { AST_NODE_TYPES } from '@typescript-eslint/types';

import { hasCommentInRange } from '../has-comment-in-range.js';
import { hasParenthesizedReceiver } from '../has-parenthesized-receiver.js';
import type { RuleContext, RuleFix, RuleListener } from '../rule-types.js';
import type { ZodImportScope } from '../zod-import-scope.js';
import { ZOD_NON_SCHEMA_HELPER_NAMES } from '../zod-non-schema-helper-names.js';

type MessageIds = 'missingTypeParameter' | 'removeBrandFunction';

export function buildRequireBrandTypeParameterCreate(
  scope: ZodImportScope,
): (context: Readonly<RuleContext<MessageIds>>) => RuleListener {
  return function create(context) {
    const { createSchemaVisitor, collectZodChainMethods, isZodFactoryChainItem } =
      scope.createTracker({
        kind: 'value',
        settings: context.settings,
        sourceCode: context.sourceCode,
      });

    return createSchemaVisitor({
      // The local chain only: a `brand()` behind the binding is reported on the binding.
      localSchemas: true,
      onSchema(node): void {
        const methods = collectZodChainMethods(node);

        // Past a helper, `brand` is called on a parse result or the like, not on a schema.
        const brandMethod = methods.find(
          (it) => it.name === 'brand' || ZOD_NON_SCHEMA_HELPER_NAMES.includes(it.name),
        );

        if (brandMethod?.name !== 'brand') {
          return;
        }

        const brandNode = brandMethod.node;

        const { typeArguments } = brandNode;

        // `.brand('id')` infers the brand from its argument.
        if ((typeArguments && typeArguments.params.length > 0) || brandNode.arguments.length > 0) {
          return;
        }

        const brandCalleeNode = brandNode.callee;

        // A `brand` called bare or on the namespace is a factory, not the `.brand()` method.
        if (
          brandCalleeNode.type !== AST_NODE_TYPES.MemberExpression ||
          isZodFactoryChainItem(brandMethod)
        ) {
          return;
        }

        const removal: TSESTree.Range = [brandCalleeNode.object.range[1], brandNode.range[1]];

        context.report({
          messageId: 'missingTypeParameter',
          node: brandCalleeNode.property,
          // Cutting at the receiver's end would leave a closing parenthesis behind, or drop a comment.
          suggest:
            hasParenthesizedReceiver(brandCalleeNode) ||
            hasCommentInRange(context.sourceCode, removal)
              ? []
              : [
                  {
                    messageId: 'removeBrandFunction',
                    fix(fixer): RuleFix {
                      return fixer.removeRange(removal);
                    },
                  },
                ],
        });
      },
    });
  };
}
