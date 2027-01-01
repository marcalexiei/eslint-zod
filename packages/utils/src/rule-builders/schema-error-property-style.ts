import type { TSESTree } from '@typescript-eslint/types';
import { AST_NODE_TYPES } from '@typescript-eslint/types';
import esquery from 'esquery';

import type { OptionsWithDefaults } from '../create-rule-creator.js';
import { findStaticProperty } from '../get-static-property-name.js';
import type { RuleContext, RuleListener } from '../rule-types.js';
import type { ZodImportScope } from '../zod-import-scope.js';

type MessageIds = 'invalidStyle' | 'invalidSelector';

export interface SchemaErrorPropertyStyleOptions {
  selector: string;
  example: string;
}

export function buildSchemaErrorPropertyStyleCreate(
  scope: ZodImportScope,
): (
  context: Readonly<RuleContext<MessageIds, [SchemaErrorPropertyStyleOptions]>>,
  options: Readonly<OptionsWithDefaults<[SchemaErrorPropertyStyleOptions]>>,
) => RuleListener {
  return function create(context, [{ selector, example }]) {
    const file = scope.read(context);

    let parsedSelector: ReturnType<typeof esquery.parse>;

    /**
     * Parsing `selector` to ensure it is valid,
     * if not report an error and return empty rule listener
     */
    try {
      parsedSelector = esquery.parse(selector);
    } catch {
      context.report({
        loc: { line: 1, column: 0 },
        messageId: 'invalidSelector',
        data: { selector },
      });
      return {};
    }

    return file.visitSchemas({
      onSchema({ calls }): void {
        for (const { name, node: call } of calls) {
          if (name !== 'refine' && name !== 'custom') {
            continue;
          }
          // Error should be the second parameter, if not present stop processing
          const params = call.arguments.at(1);

          let errorMessageNode: TSESTree.Node | undefined;

          switch (params?.type) {
            case AST_NODE_TYPES.Literal:
            case AST_NODE_TYPES.TemplateLiteral:
              errorMessageNode = params;
              break;

            case AST_NODE_TYPES.ObjectExpression:
              errorMessageNode = findStaticProperty(params, 'error')?.value;
              break;

            // no default
          }

          if (
            !errorMessageNode ||
            esquery.matches(errorMessageNode as never, parsedSelector, errorMessageNode as never)
          ) {
            continue;
          }

          context.report({
            node: call,
            messageId: 'invalidStyle',
            data: {
              selector,
              example,
              actual: context.sourceCode.getText(errorMessageNode),
            },
          });
        }
      },
    });
  };
}
