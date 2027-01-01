import type { TSESTree } from '@typescript-eslint/types';
import { AST_NODE_TYPES } from '@typescript-eslint/types';

import { isFunctionNode } from '../is-function-node.js';
import type { RuleContext, RuleListener } from '../rule-types.js';
import type { ZodFile } from '../zod-file.js';
import type { ZodImportScope } from '../zod-import-scope.js';

type MessageIds = 'functionScopedSchema';

/**
 * The two recursive-schema idioms where a function is the schema's only legal home:
 * an object getter, and the thunk passed to `z.lazy()`.
 * Walking past one leaves the enclosing scope — not the thunk — deciding whether to report.
 */
function isRecursiveSchemaThunk(node: TSESTree.Node, file: ZodFile): boolean {
  const { parent } = node;

  return parent?.type === AST_NODE_TYPES.Property
    ? parent.kind === 'get' && parent.value === node
    : parent?.type === AST_NODE_TYPES.CallExpression &&
        parent.callee !== node &&
        file.getChain(parent)?.factory === 'lazy';
}

/**
 * Flags a zod schema constructed inside a function body — `() => z.string()`,
 * or a schema declared in a function's block — instead of once at module scope.
 * Under `import 'zod/compile'` a schema instance is compiled lazily on first parse,
 * so a per-call schema is rebuilt (and recompiled) on every call.
 */
export function buildNoFunctionScopedSchemaCreate(
  scope: ZodImportScope,
): (context: Readonly<RuleContext<MessageIds>>) => RuleListener {
  return function create(context) {
    const file = scope.read(context);
    // Populated with every reported root,
    // so a schema nested inside another reported schema (`z.object({ a: z.string() })`) is reported once.
    const reportedSchemaCalls = new WeakSet<TSESTree.CallExpression>();

    return file.visitSchemas({
      onSchema(schema): void {
        // Past a property access (`z.object({…}).shape.a.optional()`), the schema read from is reported.
        if (schema.factory === null || !schema.isProven) {
          return;
        }

        const { node } = schema;
        let current: TSESTree.Node = node;

        while (current.type !== AST_NODE_TYPES.Program) {
          const parent: TSESTree.Node = current.parent;

          if (parent.type === AST_NODE_TYPES.CallExpression && reportedSchemaCalls.has(parent)) {
            return;
          }

          if (isFunctionNode(parent) && !isRecursiveSchemaThunk(parent, file)) {
            reportedSchemaCalls.add(node);
            context.report({ node, messageId: 'functionScopedSchema' });
            return;
          }

          current = parent;
        }
      },
    });
  };
}
