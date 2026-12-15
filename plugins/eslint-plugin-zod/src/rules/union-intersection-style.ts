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
      resolveZodImport,
      resolveZodSchema,
    } = zodImportScope.createTracker({ kind: 'value', settings: context.settings, sourceCode });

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

    // a sequence keeps its parentheses as an argument or array element
    function getOperandText(node: TSESTree.Node): string {
      const text = sourceCode.getText(node);
      return node.type === AST_NODE_TYPES.SequenceExpression ? `(${text})` : text;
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

    // how `factory` is reachable at `at` from the receiver's import: `union` or `z.union`, `null` when none provides it
    function getFactoryText(
      factory: string,
      at: TSESTree.Node,
      receiver: TSESTree.Node,
    ): string | null {
      const source = resolveZodImport(getChainRoot(receiver))?.declaration.source.value ?? null;
      const scope = sourceCode.getScope(at);
      const accessible = getZodImportBindings().filter(
        (binding) =>
          (source === null || binding.declaration.source.value === source) &&
          findVariable(scope, binding.local.name)?.defs[0]?.node === binding.local.parent,
      );
      // with no known source, two zod versions in scope leave the factory ambiguous
      if (new Set(accessible.map((binding) => binding.declaration.source.value)).size > 1) {
        return null;
      }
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
                // a receiver needing parentheses is left alone, like array-style does
                (receiver.type !== AST_NODE_TYPES.Identifier &&
                  receiver.type !== AST_NODE_TYPES.CallExpression) ||
                // zod/mini and core schemas are valid operands but have no `.or()` / `.and()`
                !resolveZodSchema(receiver) ||
                hasCommentOutsideOperands(factoryCall, receiver, argument)
              ) {
                return null;
              }
              return fixer.replaceText(
                factoryCall,
                `${sourceCode.getText(receiver)}.${METHOD_BY_FACTORY.get(schemaType)}(${getOperandText(argument)})`,
              );
            },
          });
        },
      });
    }

    return createSchemaVisitor({
      localSchemas: true,
      onSchema(node, meta): void {
        const { methods, localStart, binding } = collectZodSchemaChain(node);
        if (!binding && !resolveZodImport(getChainRoot(node))) {
          return;
        }
        // a chain with a computed member has no nodes to fix, so it is reported without one
        if (methods.length === 0) {
          for (const method of meta.methods) {
            if (ZOD_NON_SCHEMA_PRODUCING_METHODS.includes(method)) {
              return;
            }
            const factory = FACTORY_BY_METHOD.get(method);
            if (factory) {
              context.report({ node, messageId: 'useFunction', data: { factory, method } });
              return;
            }
          }
          return;
        }
        // the calls behind a local binding are reported on the binding's own chain
        for (const item of methods.slice(localStart)) {
          const factory = FACTORY_BY_METHOD.get(item.name);
          // the receiver must be a schema, not a parse result (`schema.parse(x).q.or(…)`)
          if (!factory || !item.member || !resolveZodSchema(item.member.object)) {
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
              const factoryText = getFactoryText(factory, methodCall, member.object);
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
