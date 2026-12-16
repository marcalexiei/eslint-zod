import { RuleTester } from '@typescript-eslint/rule-tester';

import { consistentImportSource } from './consistent-import-source.js';

const SETTINGS = {
  zod: { importSources: ['~/lib/zod', { source: '@hono/zod-openapi', export: 'z' }] },
};

const ruleTester = new RuleTester();

ruleTester.run(consistentImportSource.name, consistentImportSource, {
  valid: [
    { code: 'import * as z from "zod"' },
    { code: 'import { z } from "zod"' },
    { code: 'import z from "zod"' },
    {
      code: 'import z from "zod"',
      options: [{ sources: ['zod'] }],
    },
    {
      code: 'import z from "zod/v4"',
      options: [{ sources: ['zod/v4'] }],
    },
    {
      name: 'zod-mini import is out of scope',
      code: 'import z from "zod/mini"',
    },
    {
      name: 'configured sources are never reported',
      code: 'import { z } from "@hono/zod-openapi"; import * as y from "~/lib/zod";',
      settings: SETTINGS,
    },
    {
      name: 'a configured source can be required',
      code: 'import { z } from "@hono/zod-openapi"',
      options: [{ sources: ['@hono/zod-openapi'] }],
      settings: SETTINGS,
    },
  ],
  invalid: [
    {
      name: 'namespace',
      code: 'import * as z from "zod/v4"',
      errors: [
        {
          messageId: 'sourceNotAllowed',
          data: { source: 'zod/v4', sources: '"zod"' },
          suggestions: [
            {
              messageId: 'replaceSource',
              data: { valid: 'zod', invalid: 'zod/v4' },
              output: 'import * as z from "zod"',
            },
          ],
        },
      ],
    },
    {
      name: 'default',
      code: 'import z from "zod"',
      options: [{ sources: ['zod/v4'] }],
      errors: [
        {
          messageId: 'sourceNotAllowed',
          data: { source: 'zod', sources: '"zod/v4"' },
          suggestions: [
            {
              messageId: 'replaceSource',
              data: { valid: 'zod/v4', invalid: 'zod' },
              output: 'import z from "zod/v4"',
            },
          ],
        },
      ],
    },
    {
      code: 'import z from "zod/v4"',
      errors: [
        {
          messageId: 'sourceNotAllowed',
          data: { source: 'zod/v4', sources: '"zod"' },
          suggestions: [
            {
              messageId: 'replaceSource',
              data: { valid: 'zod', invalid: 'zod/v4' },
              output: 'import z from "zod"',
            },
          ],
        },
      ],
    },
    {
      name: 'should keep quote style',
      code: "import z from 'zod/v3'",
      errors: [
        {
          messageId: 'sourceNotAllowed',
          data: { source: 'zod/v3', sources: '"zod"' },
          suggestions: [
            {
              messageId: 'replaceSource',
              data: { valid: 'zod', invalid: 'zod/v3' },
              output: "import z from 'zod'",
            },
          ],
        },
      ],
    },
    {
      name: 'multiple sources, multiple suggestions',
      code: 'import z from "zod/v3"',
      options: [{ sources: ['zod', 'zod/v4'] }],
      errors: [
        {
          messageId: 'sourceNotAllowed',
          data: { source: 'zod/v3', sources: '"zod", "zod/v4"' },
          suggestions: [
            {
              messageId: 'replaceSource',
              data: { valid: 'zod', invalid: 'zod/v3' },
              output: 'import z from "zod"',
            },
            {
              messageId: 'replaceSource',
              data: { valid: 'zod/v4', invalid: 'zod/v3' },
              output: 'import z from "zod/v4"',
            },
          ],
        },
      ],
    },
    {
      name: 'an export source is suggested for an import of just its export',
      code: 'import { z } from "zod"',
      options: [{ sources: ['@hono/zod-openapi', '~/lib/zod'] }],
      settings: SETTINGS,
      errors: [
        {
          messageId: 'sourceNotAllowed',
          data: { source: 'zod', sources: '"@hono/zod-openapi", "~/lib/zod"' },
          suggestions: [
            {
              messageId: 'replaceSource',
              data: { valid: '@hono/zod-openapi', invalid: 'zod' },
              output: 'import { z } from "@hono/zod-openapi"',
            },
            {
              messageId: 'replaceSource',
              data: { valid: '~/lib/zod', invalid: 'zod' },
              output: 'import { z } from "~/lib/zod"',
            },
          ],
        },
      ],
    },
    {
      name: 'a default export source is suggested for a default import',
      code: 'import z from "zod"',
      options: [{ sources: ['~/lib/default'] }],
      settings: { zod: { importSources: [{ source: '~/lib/default', export: 'default' }] } },
      errors: [
        {
          messageId: 'sourceNotAllowed',
          data: { source: 'zod', sources: '"~/lib/default"' },
          suggestions: [
            {
              messageId: 'replaceSource',
              data: { valid: '~/lib/default', invalid: 'zod' },
              output: 'import z from "~/lib/default"',
            },
          ],
        },
      ],
    },
    {
      name: 'a default export source is not suggested for a named import',
      code: 'import { z } from "zod"',
      options: [{ sources: ['~/lib/default'] }],
      settings: { zod: { importSources: [{ source: '~/lib/default', export: 'default' }] } },
      errors: [
        {
          messageId: 'sourceNotAllowed',
          data: { source: 'zod', sources: '"~/lib/default"' },
          suggestions: [],
        },
      ],
    },
    {
      name: 'an export source is not suggested for an import with another specifier',
      code: 'import { z, string } from "zod"',
      options: [{ sources: ['@hono/zod-openapi'] }],
      settings: SETTINGS,
      errors: [
        {
          messageId: 'sourceNotAllowed',
          data: { source: 'zod', sources: '"@hono/zod-openapi"' },
          suggestions: [],
        },
      ],
    },
    {
      name: 'an export source is not suggested for a namespace import',
      code: 'import * as z from "zod"',
      options: [{ sources: ['@hono/zod-openapi'] }],
      settings: SETTINGS,
      errors: [
        {
          messageId: 'sourceNotAllowed',
          data: { source: 'zod', sources: '"@hono/zod-openapi"' },
          suggestions: [],
        },
      ],
    },
    {
      name: 'a source a string literal cannot hold as written is not suggested',
      code: 'import * as z from "zod"',
      options: [{ sources: ['C:\\lib\\zod'] }],
      settings: { zod: { importSources: ['C:\\lib\\zod'] } },
      errors: [
        {
          messageId: 'sourceNotAllowed',
          data: { source: 'zod', sources: '"C:\\lib\\zod"' },
          suggestions: [],
        },
      ],
    },
    {
      name: 'an export named like a zod factory is not suggested for that factory',
      code: 'import { string } from "zod"',
      options: [{ sources: ['~/lib/zod-string'] }],
      settings: { zod: { importSources: [{ source: '~/lib/zod-string', export: 'string' }] } },
      errors: [
        {
          messageId: 'sourceNotAllowed',
          data: { source: 'zod', sources: '"~/lib/zod-string"' },
          suggestions: [],
        },
      ],
    },
    {
      name: 'an export source is not suggested for a side-effect import',
      code: 'import "zod"',
      options: [{ sources: ['@hono/zod-openapi'] }],
      settings: SETTINGS,
      errors: [
        {
          messageId: 'sourceNotAllowed',
          data: { source: 'zod', sources: '"@hono/zod-openapi"' },
          suggestions: [],
        },
      ],
    },
  ],
});
