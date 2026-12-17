import { zodMiniImportScope } from '@eslint-zod/utils';
import { buildForbiddenSchemaFactoryCreate } from '@eslint-zod/utils/rule-patterns/forbidden-schema-factory';

import { createZodMiniPluginRule } from '../meta.js';

export const noUnknownSchema = createZodMiniPluginRule({
  name: 'no-unknown-schema',
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Disallow usage of `z.unknown()` in Zod Mini schemas',
    },
    messages: {
      noZUnknown: 'Using `z.unknown()` is not allowed. Please use a more specific schema.',
    },
    schema: [],
  },
  defaultOptions: [],
  create: buildForbiddenSchemaFactoryCreate({
    scope: zodMiniImportScope,
    factoryName: 'unknown',
    messageId: 'noZUnknown',
  }),
});
