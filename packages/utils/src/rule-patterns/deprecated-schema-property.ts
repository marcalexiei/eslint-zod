import { AST_NODE_TYPES } from '@typescript-eslint/types';

import type { RuleContext, RuleListener } from '../rule-types.js';
import type { ZodImportScope } from '../zod-import-scope.js';

/** Options for {@link buildDeprecatedSchemaPropertyCreate}. */
export interface DeprecatedSchemaPropertyOptions<TMessageIds extends string> {
  scope: ZodImportScope;

  /** Schema factories the property is accessed on, e.g. `number` and `coerce.number`. */
  factories: ReadonlyArray<string>;

  /** The deprecated property, accessed without calling it (e.g. `isInt`). */
  propertyName: string;

  /** Message reported on the property access. */
  messageId: TMessageIds;
}

/**
 * Flags a deprecated property access on a schema built by one of `factories` (`z.number().isInt`, or `amount.isInt` on a local schema).
 * Report-only: the replacement depends on surrounding code, so no fix is safe.
 */
export function buildDeprecatedSchemaPropertyCreate<TMessageIds extends string>(
  options: DeprecatedSchemaPropertyOptions<TMessageIds>,
): (context: Readonly<RuleContext<TMessageIds>>) => RuleListener {
  const { scope, factories, propertyName, messageId } = options;

  return function create(context) {
    const file = scope.read(context);
    if (file.imports.length === 0) {
      return {};
    }

    return {
      MemberExpression(node): void {
        if (
          node.computed ||
          node.property.type !== AST_NODE_TYPES.Identifier ||
          node.property.name !== propertyName
        ) {
          return;
        }
        // Also a schema bound to a `const` (`amount.isInt`), the usual form.
        const factory = file.resolveSchema(node.object)?.factory;
        if (!factory || !factories.includes(factory)) {
          return;
        }

        context.report({ node, messageId });
      },
    };
  };
}
