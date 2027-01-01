import { hasCommentInRange, zodImportScope } from '@eslint-zod/utils';
import type { ZodExportName, ZodMethodName } from '@eslint-zod/zod-api';
import type { TSESTree } from '@typescript-eslint/types';
import { AST_NODE_TYPES } from '@typescript-eslint/types';

import { createZodPluginRule } from '../meta.js';

const ZOD_UNION_INTERSECTION_STYLES = ['function', 'method'] as const;

/** Each method and the factory that builds the same schema from the receiver and the argument. */
const FACTORY_BY_METHOD: ReadonlyMap<string, string> = new Map<ZodMethodName, ZodExportName>([
  ['or', 'union'],
  ['and', 'intersection'],
]);

interface Options {
  style: (typeof ZOD_UNION_INTERSECTION_STYLES)[number];
}
type MessageIds = 'useFunction' | 'useMethod';

export const unionIntersectionStyle = createZodPluginRule<[Options], MessageIds>({
  name: 'union-intersection-style',
  meta: {
    type: 'suggestion',
    fixable: 'code',
    docs: {
      description: 'Enforce consistent Zod union and intersection style',
    },
    messages: {
      useFunction: 'Use z.{{factory}}() instead of schema.{{method}}().',
      useMethod: 'Use schema.{{method}}() instead of z.{{factory}}().',
    },
    schema: [
      {
        type: 'object',
        properties: {
          style: {
            description: 'Decides which style for zod union and intersection',
            type: 'string',
            enum: [...ZOD_UNION_INTERSECTION_STYLES],
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ style: 'function' }],
  create(context, [{ style }]) {
    const { sourceCode } = context;

    const file = zodImportScope.read(context);

    // a sequence keeps its parentheses as an argument or array element
    function getOperandText(node: TSESTree.Node): string {
      const text = sourceCode.getText(node);
      return node.type === AST_NODE_TYPES.SequenceExpression ? `(${text})` : text;
    }

    if (style === 'method') {
      return file.visitSchemas({
        factory: [...FACTORY_BY_METHOD.values()],
        onSchema({ factory, factoryCall: { node: factoryCall, member } }): void {
          const args = factoryCall.arguments;
          // `.or()` takes one option and no params, so only a two-member union has a method spelling
          const unionMembers =
            args.length === 1 && args[0].type === AST_NODE_TYPES.ArrayExpression
              ? args[0].elements
              : [];
          const operands = factory === 'union' ? unionMembers : args;
          const [receiver, argument] = operands;
          if (
            operands.length !== 2 ||
            !receiver ||
            !argument ||
            receiver.type === AST_NODE_TYPES.SpreadElement ||
            argument.type === AST_NODE_TYPES.SpreadElement
          ) {
            return;
          }
          const method = factory === 'union' ? 'or' : 'and';
          context.report({
            node: factoryCall,
            messageId: 'useMethod',
            data: { factory, method },
            fix(fixer) {
              if (
                // explicit type arguments or optional chaining have no method spelling
                factoryCall.typeArguments ||
                factoryCall.optional ||
                member?.optional ||
                // a receiver needing parentheses is left alone, like array-style does
                (receiver.type !== AST_NODE_TYPES.Identifier &&
                  receiver.type !== AST_NODE_TYPES.CallExpression) ||
                // zod/mini and core schemas are valid operands but have no `.or()` / `.and()`
                !file.resolveSchema(receiver) ||
                hasCommentInRange(sourceCode, factoryCall.range, [receiver, argument])
              ) {
                return null;
              }
              return fixer.replaceText(
                factoryCall,
                `${sourceCode.getText(receiver)}.${method}(${getOperandText(argument)})`,
              );
            },
          });
        },
      });
    }

    return file.visitSchemas({
      localSchemas: true,
      onSchema({ calls, ownStart, source }): void {
        // the first call is the factory, or chained on a property that may not be a schema
        for (const { name: method, node: methodCall, member } of calls.slice(
          Math.max(ownStart, 1),
        )) {
          const factory = FACTORY_BY_METHOD.get(method);
          if (!factory) {
            continue;
          }
          context.report({
            node: methodCall,
            messageId: 'useFunction',
            data: { factory, method },
            fix(fixer) {
              const [argument] = methodCall.arguments;
              // extra arguments, a spread, explicit type arguments or optional chaining have no function spelling
              if (
                !member ||
                methodCall.arguments.length !== 1 ||
                argument.type === AST_NODE_TYPES.SpreadElement ||
                methodCall.typeArguments ||
                methodCall.optional ||
                member.optional ||
                hasCommentInRange(sourceCode, methodCall.range, [member.object, argument])
              ) {
                return null;
              }
              const factoryText = file.getExportText(factory, methodCall, source);
              if (!factoryText) {
                return null;
              }
              const receiverText = getOperandText(member.object);
              const argumentText = getOperandText(argument);
              return fixer.replaceText(
                methodCall,
                factory === 'union'
                  ? `${factoryText}([${receiverText}, ${argumentText}])`
                  : `${factoryText}(${receiverText}, ${argumentText})`,
              );
            },
          });
        }
      },
    });
  },
});
