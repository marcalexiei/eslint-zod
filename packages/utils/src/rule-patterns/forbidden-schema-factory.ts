import type { RuleContext, RuleListener } from '../rule-types.js';
import type { ZodImportScope } from '../zod-import-scope.js';

/** Options for {@link buildForbiddenSchemaFactoryCreate}. */
export interface ForbiddenSchemaFactoryOptions<TMessageIds extends string> {
  scope: ZodImportScope;

  /** The factory to flag (e.g. `unknown`, `promise`). */
  factoryName: string;

  /** Message reported on the schema expression. */
  messageId: TMessageIds;
}

/**
 * Flags every schema built by one factory (`z.unknown()`, `z.promise()`).
 * Report-only: what replaces the schema depends on the surrounding code.
 */
export function buildForbiddenSchemaFactoryCreate<TMessageIds extends string>(
  options: ForbiddenSchemaFactoryOptions<TMessageIds>,
): (context: Readonly<RuleContext<TMessageIds>>) => RuleListener {
  const { scope, factoryName, messageId } = options;

  return function create(context) {
    const { createSchemaVisitor } = scope.createTracker({
      kind: 'value',
      settings: context.settings,
    });

    return createSchemaVisitor({
      schemaType: factoryName,
      onSchema(node): void {
        context.report({ node, messageId });
      },
    });
  };
}
