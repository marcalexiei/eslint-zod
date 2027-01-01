import { zodImportScope } from '@eslint-zod/utils';

import { createZodPluginRule } from '../meta.js';
import { NUMBER_FACTORIES } from '../utils/number-factories.js';

export const noNumberSchemaWithStep = createZodPluginRule({
  name: 'no-number-schema-with-step',
  meta: {
    fixable: 'code',
    type: 'problem',
    docs: {
      description: 'Disallow deprecated `z.number().step()`. Use `.multipleOf()` instead.',
    },
    messages: {
      useMultipleOf: '`.step()` is deprecated. Use `.multipleOf()` with the same argument instead.',
    },
    schema: [],
  },
  defaultOptions: [],

  create(context) {
    return zodImportScope.read(context).visitSchemas({
      factory: NUMBER_FACTORIES,
      onSchema({ node, methods }): void {
        const step = methods.find((it) => it.name === 'step');
        if (!step) {
          return;
        }

        context.report({
          node,
          messageId: 'useMultipleOf',
          // A computed name (`['step'](5)`) is reported without a fix.
          fix: (fixer) =>
            step.member ? fixer.replaceText(step.member.property, 'multipleOf') : null,
        });
      },
    });
  },
});
