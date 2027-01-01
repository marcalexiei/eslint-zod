import type { RuleContext, RuleListener } from '../rule-types.js';
import type { ZodImportScope } from '../zod-import-scope.js';

export function buildNoEmptyCustomSchemaCreate(
  scope: ZodImportScope,
): (context: Readonly<RuleContext<'noEmptyCustomSchema'>>) => RuleListener {
  return function create(context) {
    return scope.read(context).visitSchemas({
      factory: 'custom',
      onSchema({ factoryCall }): void {
        if (factoryCall.node.arguments.length === 0) {
          context.report({ node: factoryCall.node, messageId: 'noEmptyCustomSchema' });
        }
      },
    });
  };
}
