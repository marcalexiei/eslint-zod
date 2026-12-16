import { RuleTester } from '@typescript-eslint/rule-tester';

import { consistentImportSource } from './consistent-import-source.js';

const SETTINGS = {
  'zod-mini': { importSources: ['~/lib/zod-mini', { source: '~/lib/schemas', export: 'z' }] },
};

const ruleTester = new RuleTester();

ruleTester.run(consistentImportSource.name, consistentImportSource, {
  valid: [
    { code: 'import { z } from "zod/mini"' },
    {
      code: 'import * as z from "zod/mini"',
      options: [{ sources: ['zod/mini'] }],
    },
    {
      code: 'import * as z from "zod/v4-mini"',
      options: [{ sources: ['zod/v4-mini'] }],
    },
    {
      name: 'non-zod import is ignored',
      code: 'import z from "react"',
    },
    {
      name: 'non-mini zod import is out of scope',
      code: 'import z from "zod"',
    },
    {
      name: 'configured sources are never reported',
      code: 'import { z } from "~/lib/schemas"; import * as y from "~/lib/zod-mini";',
      settings: SETTINGS,
    },
    {
      name: 'a configured source can be required',
      code: 'import { z } from "~/lib/schemas"',
      options: [{ sources: ['~/lib/schemas'] }],
      settings: SETTINGS,
    },
  ],
  invalid: [
    {
      name: 'namespace',
      code: 'import * as z from "zod/v4-mini"',
      errors: [
        {
          messageId: 'sourceNotAllowed',
          data: { source: 'zod/v4-mini', sources: '"zod/mini"' },
          suggestions: [
            {
              messageId: 'replaceSource',
              data: { valid: 'zod/mini', invalid: 'zod/v4-mini' },
              output: 'import * as z from "zod/mini"',
            },
          ],
        },
      ],
    },
    {
      code: 'import * as z from "zod/v4-mini"',
      errors: [
        {
          messageId: 'sourceNotAllowed',
          data: { source: 'zod/v4-mini', sources: '"zod/mini"' },
          suggestions: [
            {
              messageId: 'replaceSource',
              data: { valid: 'zod/mini', invalid: 'zod/v4-mini' },
              output: 'import * as z from "zod/mini"',
            },
          ],
        },
      ],
    },
    {
      name: 'should keep quote style',
      code: "import * as z from 'zod/v4-mini'",
      options: [{ sources: ['zod/mini'] }],
      errors: [
        {
          messageId: 'sourceNotAllowed',
          data: { source: 'zod/v4-mini', sources: '"zod/mini"' },
          suggestions: [
            {
              messageId: 'replaceSource',
              data: { valid: 'zod/mini', invalid: 'zod/v4-mini' },
              output: "import * as z from 'zod/mini'",
            },
          ],
        },
      ],
    },
    {
      name: 'an export source is suggested for an import of just its export',
      code: 'import { z } from "zod/mini"',
      options: [{ sources: ['~/lib/schemas', '~/lib/zod-mini'] }],
      settings: SETTINGS,
      errors: [
        {
          messageId: 'sourceNotAllowed',
          data: { source: 'zod/mini', sources: '"~/lib/schemas", "~/lib/zod-mini"' },
          suggestions: [
            {
              messageId: 'replaceSource',
              data: { valid: '~/lib/schemas', invalid: 'zod/mini' },
              output: 'import { z } from "~/lib/schemas"',
            },
            {
              messageId: 'replaceSource',
              data: { valid: '~/lib/zod-mini', invalid: 'zod/mini' },
              output: 'import { z } from "~/lib/zod-mini"',
            },
          ],
        },
      ],
    },
    {
      name: 'a default export source is not suggested for a named import',
      code: 'import { z } from "zod/mini"',
      options: [{ sources: ['~/lib/default'] }],
      settings: { 'zod-mini': { importSources: [{ source: '~/lib/default', export: 'default' }] } },
      errors: [
        {
          messageId: 'sourceNotAllowed',
          data: { source: 'zod/mini', sources: '"~/lib/default"' },
          suggestions: [],
        },
      ],
    },
    {
      name: 'an export source is not suggested for an import with another specifier',
      code: 'import { z, string } from "zod/mini"',
      options: [{ sources: ['~/lib/schemas'] }],
      settings: SETTINGS,
      errors: [
        {
          messageId: 'sourceNotAllowed',
          data: { source: 'zod/mini', sources: '"~/lib/schemas"' },
          suggestions: [],
        },
      ],
    },
    {
      name: 'an export source is not suggested for a namespace import',
      code: 'import * as z from "zod/mini"',
      options: [{ sources: ['~/lib/schemas'] }],
      settings: SETTINGS,
      errors: [
        {
          messageId: 'sourceNotAllowed',
          data: { source: 'zod/mini', sources: '"~/lib/schemas"' },
          suggestions: [],
        },
      ],
    },
    {
      name: 'a source a string literal cannot hold as written is not suggested',
      code: 'import * as z from "zod/mini"',
      options: [{ sources: ['C:\\lib\\zod-mini'] }],
      settings: { 'zod-mini': { importSources: ['C:\\lib\\zod-mini'] } },
      errors: [
        {
          messageId: 'sourceNotAllowed',
          data: { source: 'zod/mini', sources: '"C:\\lib\\zod-mini"' },
          suggestions: [],
        },
      ],
    },
    {
      name: 'an export named like a zod factory is not suggested for that factory',
      code: 'import { string } from "zod/mini"',
      options: [{ sources: ['~/lib/zod-string'] }],
      settings: {
        'zod-mini': { importSources: [{ source: '~/lib/zod-string', export: 'string' }] },
      },
      errors: [
        {
          messageId: 'sourceNotAllowed',
          data: { source: 'zod/mini', sources: '"~/lib/zod-string"' },
          suggestions: [],
        },
      ],
    },
    {
      name: 'an export source is not suggested for a side-effect import',
      code: 'import "zod/mini"',
      options: [{ sources: ['~/lib/schemas'] }],
      settings: SETTINGS,
      errors: [
        {
          messageId: 'sourceNotAllowed',
          data: { source: 'zod/mini', sources: '"~/lib/schemas"' },
          suggestions: [],
        },
      ],
    },
  ],
});
