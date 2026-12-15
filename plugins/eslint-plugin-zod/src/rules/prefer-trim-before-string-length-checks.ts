import {
  ZOD_NON_SCHEMA_PRODUCING_METHODS,
  hasCommentInRange,
  hasParenthesizedReceiver,
  zodImportScope,
} from '@eslint-zod/utils';
import type { ZodMethodName } from '@eslint-zod/zod-api';
import type { TSESTree } from '@typescript-eslint/types';

import { createZodPluginRule } from '../meta.js';
import { isRecordKeySchema } from '../utils/is-record-key-schema.js';

const LENGTH_CHECK_METHODS: ReadonlySet<string> = new Set<ZodMethodName>([
  'min',
  'max',
  'length',
  'nonempty',
]);

/** Methods `.trim()` can move past: any other may read the untrimmed value. */
const TRIM_MOVABLE_PAST: ReadonlySet<string> = new Set([
  ...LENGTH_CHECK_METHODS,
  'describe' satisfies ZodMethodName,
  'meta' satisfies ZodMethodName,
]);

export const preferTrimBeforeStringLengthChecks = createZodPluginRule({
  name: 'prefer-trim-before-string-length-checks',
  meta: {
    type: 'problem',
    fixable: 'code',
    docs: {
      description:
        'Enforce `.trim()` is called before string length checks to ensure accurate validation',
    },
    messages: {
      trimBeforeLengthCheck:
        '`.trim()` must be called before length checks (`.min()`, `.max()`, `.length()`, `.nonempty()`) to ensure accurate validation.',
    },
    schema: [],
  },
  defaultOptions: [],
  create(context) {
    const { createSchemaVisitor, collectZodChainMethods, isZodSchemaOfType } =
      zodImportScope.createTracker({
        kind: 'value',
        settings: context.settings,
      });

    return createSchemaVisitor({
      schemaType: 'string',
      onSchema(node, zodSchemaMeta): void {
        if (isRecordKeySchema(node, isZodSchemaOfType)) {
          return;
        }

        const chain = collectZodChainMethods(node);
        // What follows `.parse()` is a native method on its result.
        const schemaEnd = chain.findIndex((m) => ZOD_NON_SCHEMA_PRODUCING_METHODS.includes(m.name));
        const methods = schemaEnd === -1 ? chain : chain.slice(0, schemaEnd);

        const trimIndex = methods.findIndex((m) => m.name === 'trim');
        const firstLengthCheckIndex = methods.findIndex((m) => LENGTH_CHECK_METHODS.has(m.name));
        // A missing trim (-1) sorts first too.
        if (firstLengthCheckIndex === -1 || trimIndex < firstLengthCheckIndex) {
          return;
        }

        context.report({
          node,
          messageId: 'trimBeforeLengthCheck',
          fix(fixer) {
            const { node: trimMethodNode, member: trimCallee } = methods[trimIndex];
            // Cutting at a parenthesized receiver's end would leave its closing parenthesis behind.
            if (
              zodSchemaMeta.schemaDecl === 'named' ||
              !trimCallee ||
              hasParenthesizedReceiver(trimCallee) ||
              methods.slice(1, trimIndex).some((it) => !TRIM_MOVABLE_PAST.has(it.name))
            ) {
              return null;
            }

            const trimRange: TSESTree.Range = [trimCallee.object.range[1], trimMethodNode.range[1]];
            if (hasCommentInRange(context.sourceCode, trimRange)) {
              return null;
            }

            return [
              fixer.removeRange(trimRange),
              fixer.insertTextAfter(methods[0].node, '.trim()'),
            ];
          },
        });
      },
    });
  },
});
