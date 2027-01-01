import { zodImportScope } from '@eslint-zod/utils';

import { createZodPluginRule } from '../meta.js';
import { isRecordKeySchema } from '../utils/is-record-key-schema.js';

export const preferStringSchemaWithTrim = createZodPluginRule({
  name: 'prefer-string-schema-with-trim',
  meta: {
    type: 'problem',
    fixable: 'code',
    docs: {
      description: 'Enforce `z.string().trim()` to prevent accidental leading/trailing whitespace',
    },
    messages: {
      addTrim: '`z.string()` schemas should use `.trim()`.',
    },
    schema: [],
  },
  defaultOptions: [],
  create(context) {
    const file = zodImportScope.read(context);

    return file.visitSchemas({
      factory: 'string',
      onSchema(schema): void {
        const { node, factoryCall, methods } = schema;
        if (isRecordKeySchema(schema, file) || methods.some((it) => it.name === 'trim')) {
          return;
        }

        context.report({
          node,
          messageId: 'addTrim',
          fix: (fixer) =>
            factoryCall.member ? fixer.insertTextAfter(factoryCall.node, '.trim()') : null,
        });
      },
    });
  },
});
