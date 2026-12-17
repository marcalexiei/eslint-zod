import { zodImportScope } from '@eslint-zod/utils';
import { buildConsistentImportSourceCreate } from '@eslint-zod/utils/rule-builders/consistent-import-source';

import { createZodPluginRule } from '../meta.js';

export const consistentImportSource = createZodPluginRule({
  name: 'consistent-import-source',
  meta: {
    hasSuggestions: true,
    type: 'suggestion',
    docs: {
      description: 'Enforce consistent source from Zod imports',
    },
    messages: {
      sourceNotAllowed: '"{{source}}" is not allowed. Available values are: {{sources}}',
      replaceSource: 'Replace "{{invalid}}" with "{{valid}}"',
    },
    schema: [
      {
        type: 'object',
        properties: {
          sources: {
            type: 'array',
            description:
              'Allowed Zod import sources: built-in ones, or ones configured in settings.',
            items: {
              type: 'string',
            },
            minItems: 1,
            uniqueItems: true,
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ sources: ['zod'] }],
  create: buildConsistentImportSourceCreate(zodImportScope),
});
