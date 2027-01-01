import type { TSESTree } from '@typescript-eslint/types';
import { AST_NODE_TYPES } from '@typescript-eslint/types';

import { isFunctionNode } from '../is-function-node.js';
import type { RuleContext, RuleListener } from '../rule-types.js';
import type { ZodImportScope } from '../zod-import-scope.js';

type MessageIds = 'noThrowInRefine';

/** Reports a `throw` whose closest function is the callback of a `refine` call. */
export function buildNoThrowInRefineCreate(
  scope: ZodImportScope,
): (context: Readonly<RuleContext<MessageIds>>) => RuleListener {
  return function create(context) {
    const file = scope.read(context);
    if (file.imports.length === 0) {
      return {};
    }

    return {
      ThrowStatement(node): void {
        let current: TSESTree.Node = node;
        while (
          current.type !== AST_NODE_TYPES.Program &&
          current.type !== AST_NODE_TYPES.StaticBlock &&
          !isFunctionNode(current)
        ) {
          current = current.parent;
        }
        const call = current.parent;
        if (call?.type !== AST_NODE_TYPES.CallExpression || call.arguments[0] !== current) {
          return;
        }
        const schema = file.getChain(call);
        if (schema?.source && schema.calls.at(-1)?.name === 'refine') {
          context.report({ node, messageId: 'noThrowInRefine' });
        }
      },
    };
  };
}
