import { AST_NODE_TYPES } from '@typescript-eslint/types';

import { getStaticPropertyName } from '../get-static-property-name.js';
import type { RuleContext, RuleListener } from '../rule-types.js';
import type { ZodImportScope } from '../zod-import-scope.js';

/** Options for {@link buildDeprecatedSchemaMethodCreate}. */
export interface DeprecatedSchemaMethodOptions<TMessageIds extends string> {
  scope: ZodImportScope;

  /** The deprecated method as chained on a schema (e.g. `isOptional`). */
  methodName: string;

  /** Message reported on the call. */
  messageId: TMessageIds;
}

/**
 * Flags a call to a deprecated method of a schema (`.isOptional()`), a local one included.
 * The same method on a parse result is not zod's, so it is left alone.
 * Report-only: the `safeParse(…)` replacement would duplicate the schema expression.
 */
export function buildDeprecatedSchemaMethodCreate<TMessageIds extends string>(
  options: DeprecatedSchemaMethodOptions<TMessageIds>,
): (context: Readonly<RuleContext<TMessageIds>>) => RuleListener {
  const { scope, methodName, messageId } = options;

  return function create(context) {
    const file = scope.read(context);
    if (file.imports.length === 0) {
      return {};
    }

    return {
      CallExpression(node): void {
        const { callee } = node;
        if (
          callee.type === AST_NODE_TYPES.MemberExpression &&
          getStaticPropertyName(callee) === methodName &&
          file.isSchemaOrProperty(callee.object)
        ) {
          context.report({ node, messageId });
        }
      },
    };
  };
}
