import { zodImportScope } from '@eslint-zod/utils';
import { buildForbiddenSchemaFactoryCreate } from '@eslint-zod/utils/rule-patterns/forbidden-schema-factory';

import { createZodPluginRule } from '../meta.js';

export const noPromiseSchema = createZodPluginRule({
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
    scope: zodImportScope,
    factoryName: 'promise',
    messageId: 'noPromiseSchema',
  }),
});
