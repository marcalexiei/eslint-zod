import { hasCommentInRange, zodImportScope } from '@eslint-zod/utils';
import { AST_NODE_TYPES } from '@typescript-eslint/types';

import { createZodPluginRule } from '../meta.js';

const ZOD_ARRAY_STYLES = ['function', 'method'];

interface Options {
  style: (typeof ZOD_ARRAY_STYLES)[number];
}
type MessageIds = 'useFunction' | 'useMethod';

const defaultOptions: Options = { style: 'function' };

export const arrayStyle = createZodPluginRule<[Options], MessageIds>({
  name: 'array-style',
  meta: {
    type: 'suggestion',
    fixable: 'code',
    docs: {
      description: 'Enforce consistent Zod array style',
    },
    messages: {
      useFunction: 'Use z.array(schema) instead of schema.array().',
      useMethod: 'Use schema.array() instead of z.array(schema).',
    },
    schema: [
      {
        type: 'object',
        properties: {
          style: {
            description: 'Decides which style for zod array function',
            type: 'string',
            enum: ZOD_ARRAY_STYLES,
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [defaultOptions],
  create(context, [{ style }]) {
    const { sourceCode } = context;

    const file = zodImportScope.read(context);

    if (style === 'method') {
      return file.visitSchemas({
        factory: 'array',
        onSchema({ node, factoryCall }): void {
          context.report({
            node,
            messageId: 'useMethod',
            fix(fixer) {
              // a custom array error, explicit type arguments or optional chaining have no method spelling
              if (
                !factoryCall.member ||
                factoryCall.member.optional ||
                factoryCall.node.arguments.length !== 1 ||
                factoryCall.node.typeArguments ||
                factoryCall.node.optional
              ) {
                return null;
              }
              const arrayCall = factoryCall.node;
              const [arg] = arrayCall.arguments;
              // anything else needs parentheses in method position, or is not a schema to begin with
              if (
                arg.type !== AST_NODE_TYPES.Identifier &&
                arg.type !== AST_NODE_TYPES.MemberExpression &&
                arg.type !== AST_NODE_TYPES.CallExpression
              ) {
                return null;
              }
              // the fix keeps only the argument text, so a comment outside it would be dropped
              if (hasCommentInRange(sourceCode, arrayCall.range, [arg])) {
                return null;
              }
              return fixer.replaceText(arrayCall, `${sourceCode.getText(arg)}.array()`);
            },
          });
        },
      });
    }

    return file.visitSchemas({
      onSchema({ node, methods, source }): void {
        // if there is a param the array has already a schema inside
        const array = methods.find((it) => it.name === 'array' && it.node.arguments.length === 0);
        if (!array) {
          return;
        }
        const { node: arrayNode, member } = array;
        context.report({
          node,
          messageId: 'useFunction',
          fix(fixer) {
            const factory = file.getExportText('array', arrayNode, source);
            // only the receiver's text is kept
            if (
              !factory ||
              !member ||
              hasCommentInRange(sourceCode, [member.object.range[1], arrayNode.range[1]])
            ) {
              return null;
            }
            return fixer.replaceText(arrayNode, `${factory}(${sourceCode.getText(member.object)})`);
          },
        });
      },
    });
  },
});
