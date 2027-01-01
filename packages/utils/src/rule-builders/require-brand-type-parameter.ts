import { buildZodChainRemoveMethodFix } from '../build-zod-chain-remove-method-fix.js';
import type { RuleContext, RuleFix, RuleListener } from '../rule-types.js';
import type { ZodImportScope } from '../zod-import-scope.js';

type MessageIds = 'missingTypeParameter' | 'removeBrandFunction';

export function buildRequireBrandTypeParameterCreate(
  scope: ZodImportScope,
): (context: Readonly<RuleContext<MessageIds>>) => RuleListener {
  return function create(context) {
    return scope.read(context).visitSchemas({
      localSchemas: true,
      onSchema({ methods, ownCalls }): void {
        // The calls written here only: a `brand()` behind the binding is reported on the binding.
        const brand = ownCalls.find((it) => it.name === 'brand' && methods.includes(it));
        // `.brand('id')` infers the brand from its argument.
        if (!brand || brand.node.typeArguments?.params.length || brand.node.arguments.length > 0) {
          return;
        }

        context.report({
          messageId: 'missingTypeParameter',
          node: brand.member?.property ?? brand.node,
          suggest: [
            {
              messageId: 'removeBrandFunction',
              fix: (fixer): RuleFix | null =>
                buildZodChainRemoveMethodFix({
                  fixer,
                  method: brand,
                  sourceCode: context.sourceCode,
                }),
            },
          ],
        });
      },
    });
  };
}
