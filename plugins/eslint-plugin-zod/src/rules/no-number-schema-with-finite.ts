import { buildZodChainRemoveMethodFix, zodImportScope } from '@eslint-zod/utils';

import { createZodPluginRule } from '../meta.js';
import { NUMBER_FACTORIES } from '../utils/number-factories.js';

export const noNumberSchemaWithFinite = createZodPluginRule({
  name: 'no-number-schema-with-finite',
  meta: {
    fixable: 'code',
    type: 'problem',
    docs: {
      description:
        'Disallow deprecated `z.number().finite()`. In Zod 4+ number schemas do not allow infinite values by default, so it is a no-op.',
    },
    messages: {
      removeFinite:
        '`.finite()` is deprecated. In Zod 4+ `z.number()` does not allow infinite values by default. Remove this call.',
    },
    schema: [],
  },
  defaultOptions: [],

  create(context) {
    return zodImportScope.read(context).visitSchemas({
      factory: NUMBER_FACTORIES,
      onSchema({ node, methods }): void {
        const finite = methods.find((it) => it.name === 'finite');
        if (!finite) {
          return;
        }

        context.report({
          node,
          messageId: 'removeFinite',
          fix: (fixer) =>
            buildZodChainRemoveMethodFix({
              fixer,
              method: finite,
              sourceCode: context.sourceCode,
            }),
        });
      },
    });
  },
});
