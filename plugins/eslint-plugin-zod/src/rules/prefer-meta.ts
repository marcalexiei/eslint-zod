import { zodImportScope } from '@eslint-zod/utils';
import { buildPreferMetaCreate } from '@eslint-zod/utils/rule-builders/prefer-meta';

import { createZodPluginRule } from '../meta.js';

export const preferMeta = createZodPluginRule({
  name: 'prefer-meta',
  meta: {
    type: 'suggestion',
    fixable: 'code',
    docs: {
      description: 'Enforce usage of `.meta()` over `.describe()`',
    },
    messages: {
      preferMeta:
        'The `.describe()` method still exists for compatibility with Zod 3, but `.meta()` is now the recommended approach.',
    },
    schema: [],
  },
  defaultOptions: [],
  create: buildPreferMetaCreate(zodImportScope, 'schema-method'),
});
