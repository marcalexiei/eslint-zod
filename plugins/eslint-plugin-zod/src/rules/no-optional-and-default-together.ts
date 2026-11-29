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
        let optionalMethod: (typeof methods)[number] | undefined;
        let defaultMethod: (typeof methods)[number] | undefined;
        for (const [index, method] of methods.entries()) {
          // A pair behind the binding is reported on the binding's own chain.
          if (index === localStart && optionalMethod && defaultMethod) {
            optionalMethod = undefined;
            defaultMethod = undefined;
          }
          if (ZOD_TYPE_CHANGING_METHODS.includes(method.name) || method.name === 'nonoptional') {
            optionalMethod = undefined;
            defaultMethod = undefined;
          } else if (
            ZOD_NON_SCHEMA_PRODUCING_METHODS.includes(method.name) &&
            !isZodFactoryChainItem(method)
          ) {
            // What follows is called on a parse result or the like, not on a schema.
            break;
          } else if (method.name === 'optional') {
            optionalMethod ??= method;
          } else if (method.name === 'default') {
            defaultMethod ??= method;
          }

          if (index >= localStart && optionalMethod && defaultMethod) {
            break;
          }
        }

        if (!optionalMethod || !defaultMethod) {
          return;
        }

        // Reported on whichever comes later.
        const [earlier, later] =
          methods.indexOf(optionalMethod) > methods.indexOf(defaultMethod)
            ? [defaultMethod, optionalMethod]
            : [optionalMethod, defaultMethod];
        const reportNode = later.node;

        const methodToRemove = preferredMethod === 'default' ? optionalMethod : defaultMethod;
        // A call behind the binding is shared with every other use of it, so it is not removed.
        if (
          binding &&
          methods.indexOf(earlier) < localStart &&
          (preferredMethod === 'none' || methodToRemove === earlier)
        ) {
          context.report({
            node: reportNode,
            messageId: 'noOptionalAndDefaultTogetherOnBinding',
            data: { binding: binding.name, method: earlier.name },
          });
          return;
        }

        if (preferredMethod === 'none') {
          context.report({
            node: reportNode,
            messageId: 'noOptionalAndDefaultTogether',
          });
          return;
        }

        const nodeToRemove = methodToRemove.node;

        context.report({
          node: reportNode,
          messageId: 'noOptionalAndDefaultTogetherRemoveMethod',
          data: { method: methodToRemove.name },
          fix(fixer) {
            // `.optional()` accepts a missing value when what sits in between rejects the default.
            if (
              methodToRemove === optionalMethod &&
              methods.indexOf(optionalMethod) - methods.indexOf(defaultMethod) > 1
            ) {
              return null;
            }

            if (
              readsZodSchemaKind(sourceCode, nodeToRemove) ||
              restoresZodMetadata(
                methods,
                collectZodChainConstraints(methods),
                methods.indexOf(methodToRemove),
              )
            ) {
              return null;
            }

            const calleeToRemove = methodToRemove.member;

            // The wrapper form (`z.optional(schema)`, `optional(schema)`) has no chained call to remove.
            if (!calleeToRemove || isZodFactoryChainItem(methodToRemove)) {
              return null;
            }

            // `.brand()` returns its receiver, so what is left would be the shared schema itself.
            if (
              binding &&
              methods
                .slice(localStart, methods.indexOf(methodToRemove))
                .every((it) => it.name === 'brand')
            ) {
              return null;
            }

            // Only the receiver's text is kept, without its parentheses.
            if (
              hasParenthesizedReceiver(calleeToRemove) ||
              hasCommentInRange(sourceCode, [calleeToRemove.object.range[1], nodeToRemove.range[1]])
            ) {
              return null;
            }

            return fixer.replaceText(nodeToRemove, sourceCode.getText(calleeToRemove.object));
          },
        });
      },
    });
  },
});
