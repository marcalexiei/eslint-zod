import {
  ZOD_NON_SCHEMA_PRODUCING_METHODS,
  findVariable,
  hasCommentInRange,
  zodImportScope,
} from '@eslint-zod/utils';
import type { TSESTree } from '@typescript-eslint/types';
import { AST_NODE_TYPES } from '@typescript-eslint/types';

import { createZodPluginRule } from '../meta.js';

const ZOD_UNION_INTERSECTION_STYLES = ['function', 'method'] as const;

/** Each method and the factory that builds the same schema from the receiver and the argument. */
const FACTORY_BY_METHOD: ReadonlyMap<string, string> = new Map([
  ['or', 'union'],
  ['and', 'intersection'],
]);
const METHOD_BY_FACTORY: ReadonlyMap<string, string> = new Map([
  ['union', 'or'],
  ['intersection', 'and'],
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

    const {
      createSchemaVisitor,
      collectZodSchemaChain,
      getZodChainFactory,
      getZodImportBindings,
      isZodFactoryChainItem,
      resolveZodImport,
    } = zodImportScope.createTracker({ kind: 'value', sourceCode });

    function getChainRoot(node: TSESTree.Node): TSESTree.Node {
      let root = node;
      while (
        root.type === AST_NODE_TYPES.CallExpression ||
        root.type === AST_NODE_TYPES.MemberExpression
      ) {
        root = root.type === AST_NODE_TYPES.CallExpression ? root.callee : root.object;
      }
      return root;
    }

    // most expressions need parentheses to take a method; a sequence needs them anywhere
    function getOperandText(node: TSESTree.Node, inMethodPosition: boolean): string {
      const text = sourceCode.getText(node);
      const needsParentheses = inMethodPosition
        ? node.type !== AST_NODE_TYPES.Identifier &&
          node.type !== AST_NODE_TYPES.MemberExpression &&
          node.type !== AST_NODE_TYPES.CallExpression
        : node.type === AST_NODE_TYPES.SequenceExpression;
      return needsParentheses ? `(${text})` : text;
    }

    // the fix keeps only the operands' text, so a comment around them would be dropped
    function hasCommentOutsideOperands(
      call: TSESTree.CallExpression,
      first: TSESTree.Node,
      second: TSESTree.Node,
    ): boolean {
      return (
        hasCommentInRange(sourceCode, [call.range[0], first.range[0]]) ||
        hasCommentInRange(sourceCode, [first.range[1], second.range[0]]) ||
        hasCommentInRange(sourceCode, [second.range[1], call.range[1]])
      );
    }

    // how `factory` is reachable at `at`: `union` or `z.union`, `null` when no zod import in scope provides it
    function getFactoryText(factory: string, at: TSESTree.Node): string | null {
      const scope = sourceCode.getScope(at);
      const accessible = getZodImportBindings().filter(
        (binding) =>
          findVariable(scope, binding.local.name)?.defs[0]?.node === binding.local.parent,
      );
      const named = accessible.find((binding) => binding.name === factory);
      if (named) {
        return named.local.name;
      }
      const namespace = accessible.find((binding) => binding.name === '*');
      return namespace ? `${namespace.local.name}.${factory}` : null;
    }

    if (style === 'method') {
      return createSchemaVisitor({
        schemaType: [...METHOD_BY_FACTORY.keys()],
        onSchema(node, { schemaType }): void {
          const factoryCall = getZodChainFactory(node)?.node;
          // detection matches by name, so a chain whose `z` is shadowed still reaches here
          if (!factoryCall || !resolveZodImport(getChainRoot(node))) {
            return;
          }
          const args = factoryCall.arguments;
          // `.or()` takes one option and no params, so only a two-member union has a method spelling
          const unionMembers =
            args.length === 1 && args[0].type === AST_NODE_TYPES.ArrayExpression
              ? args[0].elements
              : [];
          const operands = schemaType === 'union' ? unionMembers : args;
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
          context.report({
            node: factoryCall,
            messageId: 'useMethod',
            data: { factory: schemaType, method: METHOD_BY_FACTORY.get(schemaType) },
            fix(fixer) {
              if (
                // explicit type arguments or optional chaining have no method spelling
                factoryCall.typeArguments ||
                factoryCall.optional ||
                (factoryCall.callee.type === AST_NODE_TYPES.MemberExpression &&
                  factoryCall.callee.optional) ||
                hasCommentOutsideOperands(factoryCall, receiver, argument)
              ) {
                return null;
              }
              return fixer.replaceText(
                factoryCall,
                `${getOperandText(receiver, true)}.${METHOD_BY_FACTORY.get(schemaType)}(${getOperandText(argument, false)})`,
              );
            },
          });
        },
      });
    }

    return createSchemaVisitor({
      localSchemas: true,
      onSchema(node): void {
        const { methods, localStart, binding } = collectZodSchemaChain(node);
        if (!binding && !resolveZodImport(getChainRoot(node))) {
          return;
        }
        // the calls behind a local binding are reported on the binding's own chain
        for (const item of methods.slice(localStart)) {
          if (isZodFactoryChainItem(item)) {
            continue;
          }
          // what follows is called on a parse result or the like, not on a schema
          if (ZOD_NON_SCHEMA_PRODUCING_METHODS.includes(item.name)) {
            return;
          }
          const factory = FACTORY_BY_METHOD.get(item.name);
          if (!factory || !item.member) {
            continue;
          }
          const { node: methodCall, member } = item;
          context.report({
            node: methodCall,
            messageId: 'useFunction',
            data: { factory, method: item.name },
            fix(fixer) {
              const [argument] = methodCall.arguments;
              // extra arguments, a spread, explicit type arguments or optional chaining have no function spelling
              if (
                methodCall.arguments.length !== 1 ||
                argument.type === AST_NODE_TYPES.SpreadElement ||
                methodCall.typeArguments ||
                methodCall.optional ||
                member.optional ||
                hasCommentOutsideOperands(methodCall, member.object, argument)
              ) {
                return null;
              }
              const factoryText = getFactoryText(factory, methodCall);
              if (!factoryText) {
                return null;
              }
              const receiverText = getOperandText(member.object, false);
              const argumentText = getOperandText(argument, false);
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
