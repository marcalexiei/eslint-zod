import { zodImportScope } from '@eslint-zod/utils';
import { buildForbiddenSchemaFactoryCreate } from '@eslint-zod/utils/rule-patterns/forbidden-schema-factory';

import { createZodPluginRule } from '../meta.js';

export const noUnknownSchema = createZodPluginRule({
  name: 'no-unknown-schema',
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Disallow usage of `z.unknown()` in Zod schemas',
    },
    messages: {
      noZUnknown: 'Using `z.unknown()` is not allowed. Please use a more specific schema.',
    },
    schema: [],
  },
  defaultOptions: [],
  create: buildForbiddenSchemaFactoryCreate({
    scope: zodImportScope,
    factoryName: 'unknown',
    messageId: 'noZUnknown',
  }),
});
