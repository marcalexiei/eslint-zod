import { zodMiniImportScope } from '@eslint-zod/utils';
import { buildPreferMetaCreate } from '@eslint-zod/utils/rule-builders/prefer-meta';

import { createZodMiniPluginRule } from '../meta.js';

export const preferMeta = createZodMiniPluginRule({
  name: 'prefer-meta',
  meta: {
    type: 'suggestion',
    fixable: 'code',
    docs: {
      description: 'Enforce usage of `z.meta()` over `z.describe()`',
    },
    messages: {
      preferMeta:
        'The `z.describe()` function still exists for compatibility with Zod 3, but `z.meta()` is now the recommended approach.',
    },
    schema: [],
  },
  defaultOptions: [],
  create: buildPreferMetaCreate(zodMiniImportScope, 'standalone'),
});
