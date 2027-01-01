import { buildZodChainRemoveMethodFix, zodImportScope } from '@eslint-zod/utils';
import type { ZodMethodName } from '@eslint-zod/zod-api';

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
    const file = zodImportScope.read(context);

    return file.visitSchemas({
      factory: 'string',
      onSchema(schema): void {
        if (isRecordKeySchema(schema, file)) {
          return;
        }

        const { node, factoryCall, methods } = schema;
        const trimIndex = methods.findIndex((method) => method.name === 'trim');
        const firstLengthCheckIndex = methods.findIndex((method) =>
          LENGTH_CHECK_METHODS.has(method.name),
        );
        // A missing trim (-1) sorts first too.
        if (firstLengthCheckIndex === -1 || trimIndex < firstLengthCheckIndex) {
          return;
        }

        context.report({
          node,
          messageId: 'trimBeforeLengthCheck',
          fix(fixer) {
            if (
              !factoryCall.member ||
              methods.slice(0, trimIndex).some((it) => !TRIM_MOVABLE_PAST.has(it.name))
            ) {
              return null;
            }

            const removeTrim = buildZodChainRemoveMethodFix({
              fixer,
              method: methods[trimIndex],
              sourceCode: context.sourceCode,
            });
            return removeTrim && [removeTrim, fixer.insertTextAfter(factoryCall.node, '.trim()')];
          },
        });
      },
    });
  },
});
