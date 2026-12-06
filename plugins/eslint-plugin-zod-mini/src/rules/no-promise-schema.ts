import { zodMiniImportScope } from '@eslint-zod/utils';
import { buildForbiddenSchemaFactoryCreate } from '@eslint-zod/utils/rule-patterns/forbidden-schema-factory';

import { createZodMiniPluginRule } from '../meta.js';

export const noPromiseSchema = createZodMiniPluginRule({
  name: 'no-promise-schema',
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow deprecated `z.promise()` schemas.',
    },
    messages: {
      noPromiseSchema:
        '`z.promise()` is deprecated in Zod 4. Await the value before parsing it instead.',
    },
    schema: [],
  },
  defaultOptions: [],
  create: buildForbiddenSchemaFactoryCreate({
    scope: zodMiniImportScope,
    factoryName: 'promise',
    messageId: 'noPromiseSchema',
  }),
});
