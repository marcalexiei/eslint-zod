import {
  ZOD_NON_SCHEMA_PRODUCING_METHODS,
  ZOD_TYPE_CHANGING_METHODS,
  hasCommentInRange,
  hasParenthesizedReceiver,
  readsZodSchemaKind,
  restoresZodMetadata,
  zodImportScope,
} from '@eslint-zod/utils';

import { createZodPluginRule } from '../meta.js';

const preferredMethods = ['none', 'default', 'optional'] as const;

type PreferredMethod = (typeof preferredMethods)[number];

interface Options {
  preferredMethod: PreferredMethod;
}

type MessageIds =
  | 'noOptionalAndDefaultTogether'
  | 'noOptionalAndDefaultTogetherRemoveMethod'
  | 'noOptionalAndDefaultTogetherOnBinding';

const defaultOptions: Options = { preferredMethod: 'none' };

export const noOptionalAndDefaultTogether = createZodPluginRule<[Options], MessageIds>({
  name: 'no-optional-and-default-together',
  meta: {
    type: 'problem',
    fixable: 'code',
    docs: {
      description: 'Disallow using both `.optional()` and `.default()` on the same Zod schema',
    },
    messages: {
      noOptionalAndDefaultTogether:
        'Using both `.optional()` and `.default()` is redundant. A schema with a default value is already optional.',
      noOptionalAndDefaultTogetherRemoveMethod:
        'Using both `.optional()` and `.default()` is redundant. Remove the `.{{method}}()` method to avoid redundancy.',
      noOptionalAndDefaultTogetherOnBinding:
        'Using both `.optional()` and `.default()` is redundant: `{{binding}}` already calls `.{{method}}()`.',
    },
    schema: [
      {
        type: 'object',
        properties: {
          preferredMethod: {
            description: 'Determines which method to keep when both are present',
            type: 'string',
            enum: [...preferredMethods],
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [defaultOptions],
  create(context, [{ preferredMethod }]) {
    const { sourceCode } = context;

    const {
      createSchemaVisitor,
      collectZodSchemaChain,
      collectZodChainConstraints,
      isZodFactoryChainItem,
    } = zodImportScope.createTracker({ kind: 'value', sourceCode });

    return createSchemaVisitor({
      localSchemas: true,
      onSchema(node): void {
        const { methods, localStart, binding } = collectZodSchemaChain(node);

        // Pair the two only on the same schema:
        // in `z.string().optional().array().default([])` they sit on either side of a type change.
        let optionalIndex = -1;
        let defaultIndex = -1;
        for (const [index, method] of methods.entries()) {
          const paired = optionalIndex !== -1 && defaultIndex !== -1;
          if (
            // A pair behind the binding is reported on the binding's own chain.
            (paired && index === localStart) ||
            ZOD_TYPE_CHANGING_METHODS.includes(method.name) ||
            method.name === 'nonoptional'
          ) {
            optionalIndex = -1;
            defaultIndex = -1;
          }
          if (
            ZOD_NON_SCHEMA_PRODUCING_METHODS.includes(method.name) &&
            !isZodFactoryChainItem(method)
          ) {
            // What follows is called on a parse result or the like, not on a schema.
            break;
          }
          if (method.name === 'optional' && optionalIndex === -1) {
            optionalIndex = index;
          } else if (method.name === 'default' && defaultIndex === -1) {
            defaultIndex = index;
          }
          if (index >= localStart && optionalIndex !== -1 && defaultIndex !== -1) {
            break;
          }
        }

        if (optionalIndex === -1 || defaultIndex === -1) {
          return;
        }

        const earlierIndex = Math.min(optionalIndex, defaultIndex);
        const reportNode = methods[Math.max(optionalIndex, defaultIndex)].node;
        const removeIndex = preferredMethod === 'default' ? optionalIndex : defaultIndex;

        // A call behind the binding is shared with every other use of it, so it is not removed.
        if (
          binding &&
          earlierIndex < localStart &&
          (preferredMethod === 'none' || removeIndex === earlierIndex)
        ) {
          context.report({
            node: reportNode,
            messageId: 'noOptionalAndDefaultTogetherOnBinding',
            data: { binding: binding.name, method: methods[earlierIndex].name },
          });
          return;
        }

        if (preferredMethod === 'none') {
          context.report({ node: reportNode, messageId: 'noOptionalAndDefaultTogether' });
          return;
        }

        const methodToRemove = methods[removeIndex];
        const { member, node: nodeToRemove } = methodToRemove;

        context.report({
          node: reportNode,
          messageId: 'noOptionalAndDefaultTogetherRemoveMethod',
          data: { method: methodToRemove.name },
          fix(fixer) {
            if (
              // The wrapper form (`z.optional(schema)`, `optional(schema)`) has no chained call to remove.
              !member ||
              isZodFactoryChainItem(methodToRemove) ||
              // `.optional()` accepts a missing value when what sits in between rejects the default.
              (removeIndex === optionalIndex && optionalIndex - defaultIndex > 1) ||
              // `.brand()` returns its receiver, so what is left would be the shared schema itself.
              (binding &&
                methods.slice(localStart, removeIndex).every((it) => it.name === 'brand')) ||
              // Only the receiver's text is kept, without its parentheses.
              hasParenthesizedReceiver(member) ||
              hasCommentInRange(sourceCode, [member.object.range[1], nodeToRemove.range[1]]) ||
              readsZodSchemaKind(sourceCode, nodeToRemove) ||
              restoresZodMetadata(methods, collectZodChainConstraints(methods), removeIndex)
            ) {
              return null;
            }

            return fixer.replaceText(nodeToRemove, sourceCode.getText(member.object));
          },
        });
      },
    });
  },
});
